"""Authentication API endpoints: register, login, Google OAuth, password reset with OTP."""

import httpx
from fastapi import APIRouter, HTTPException, Depends, status
from app.models.schemas import (
    RegisterRequest, LoginRequest, GoogleAuthRequest,
    ForgotPasswordRequest, VerifyOTPRequest, ResetPasswordRequest,
    AuthResponse,
)
from app.core.database import get_database
from app.core.auth import (
    hash_password, verify_password, create_access_token,
    generate_otp, get_current_user,
)
from app.config import GOOGLE_CLIENT_ID, SMTP_HOST, SMTP_USER, SMTP_PASS, SMTP_PORT

router = APIRouter(prefix="/api/auth", tags=["auth"])


def _user_dict(user: dict) -> dict:
    """Strip sensitive fields from user dict for API responses."""
    return {
        "id": user["id"],
        "email": user["email"],
        "name": user["name"],
        "provider": user["provider"],
        "avatar_url": user.get("avatar_url", ""),
    }


@router.post("/register", response_model=AuthResponse)
async def register(request: RegisterRequest):
    """Register a new user with email and password."""
    if not request.email or not request.password:
        raise HTTPException(status_code=400, detail="Email and password are required")
    if len(request.password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    db = get_database()

    # Check if user already exists
    existing = db.get_user_by_email(request.email)
    if existing:
        raise HTTPException(status_code=409, detail="An account with this email already exists")

    # Create user
    hashed = hash_password(request.password)
    user = db.create_user(
        email=request.email,
        name=request.name,
        password_hash=hashed,
        provider="email",
    )
    if not user:
        raise HTTPException(status_code=500, detail="Failed to create account")

    token = create_access_token(user["id"], user["email"], user["name"])
    return AuthResponse(token=token, user=_user_dict(user))


@router.post("/login", response_model=AuthResponse)
async def login(request: LoginRequest):
    """Login with email and password."""
    db = get_database()
    user = db.get_user_by_email(request.email)

    if not user:
        raise HTTPException(status_code=401, detail="Invalid email or password")

    if user["provider"] != "email":
        raise HTTPException(status_code=401,
                            detail=f"This account uses {user['provider']} sign-in. Please use that method.")

    if not verify_password(request.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid email or password")

    token = create_access_token(user["id"], user["email"], user["name"])
    return AuthResponse(token=token, user=_user_dict(user))


@router.post("/google", response_model=AuthResponse)
async def google_auth(request: GoogleAuthRequest):
    """Authenticate with Google OAuth. Receives a Google ID token from the frontend."""
    try:
        # Verify the Google token
        async with httpx.AsyncClient() as client:
            resp = await client.get(
                f"https://oauth2.googleapis.com/tokeninfo?id_token={request.id_token}"
            )
            
            if resp.status_code == 200:
                google_data = resp.json()
            else:
                # Try as access_token
                resp_info = await client.get(
                    "https://www.googleapis.com/oauth2/v3/userinfo",
                    headers={"Authorization": f"Bearer {request.id_token}"}
                )
                if resp_info.status_code != 200:
                    raise HTTPException(status_code=401, detail=f"Google userinfo error: {resp_info.text}")
                google_data = resp_info.json()
                
                # Get aud for access_token to verify it was issued to our app
                resp_aud = await client.get(
                    f"https://oauth2.googleapis.com/tokeninfo?access_token={request.id_token}"
                )
                if resp_aud.status_code == 200:
                    google_data["aud"] = resp_aud.json().get("aud")
                else:
                    raise HTTPException(status_code=401, detail=f"Google tokeninfo error: {resp_aud.text}")

        email = google_data.get("email", "")
        name = google_data.get("name", google_data.get("given_name", ""))
        avatar = google_data.get("picture", "")

        if not email:
            raise HTTPException(status_code=401, detail="Could not get email from Google")

        # Verify audience matches our client ID
        # Note: some tokens might not have an 'aud' field, so we only check if it exists
        if GOOGLE_CLIENT_ID and google_data.get("aud") and google_data.get("aud") != GOOGLE_CLIENT_ID:
            raise HTTPException(status_code=401, detail=f"Aud mismatch: got {google_data.get('aud')}")

        db = get_database()
        user = db.get_user_by_email(email)

        if user:
            # Existing user — just login
            token = create_access_token(user["id"], user["email"], user["name"])
            return AuthResponse(token=token, user=_user_dict(user))
        else:
            # New user — create account
            user = db.create_user(
                email=email,
                name=name,
                provider="google",
                avatar_url=avatar,
            )
            if not user:
                raise HTTPException(status_code=500, detail="Failed to create account")
            token = create_access_token(user["id"], user["email"], user["name"])
            return AuthResponse(token=token, user=_user_dict(user))

    except HTTPException:
        raise
    except Exception as e:
        print(f"[Google Auth Error] {e}")
        raise HTTPException(status_code=500, detail="Google authentication failed")


@router.get("/me")
async def get_me(current_user: dict = Depends(get_current_user)):
    """Get current authenticated user profile."""
    db = get_database()
    user = db.get_user_by_id(current_user["user_id"])
    if not user:
        raise HTTPException(status_code=404, detail="User not found")
    return _user_dict(user)


@router.post("/forgot-password")
async def forgot_password(request: ForgotPasswordRequest):
    """Generate an OTP and send it to the user's email for password reset."""
    db = get_database()
    user = db.get_user_by_email(request.email)

    if not user:
        # Don't reveal whether the email exists
        return {"message": "If an account with that email exists, an OTP has been sent."}

    if user["provider"] != "email":
        raise HTTPException(status_code=400,
                            detail=f"This account uses {user['provider']} sign-in. Password reset is not available.")

    otp = generate_otp()
    db.save_otp(request.email, otp)

    # Try to send email, fall back to console
    if SMTP_HOST and SMTP_USER:
        try:
            _send_otp_email(request.email, otp)
            print(f"[OTP] Sent to {request.email} via email")
        except Exception as e:
            print(f"[OTP Email Error] {e}")
            print(f"[OTP] Code for {request.email}: {otp}")
    else:
        print(f"[OTP] Code for {request.email}: {otp}")

    return {"message": "If an account with that email exists, an OTP has been sent."}


@router.post("/verify-otp")
async def verify_otp_endpoint(request: VerifyOTPRequest):
    """Verify an OTP code."""
    db = get_database()
    is_valid = db.verify_otp(request.email, request.otp, mark_used=False)
    if not is_valid:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")
    return {"message": "OTP verified successfully", "verified": True}


@router.post("/reset-password")
async def reset_password(request: ResetPasswordRequest):
    """Reset password after OTP verification."""
    if len(request.new_password) < 6:
        raise HTTPException(status_code=400, detail="Password must be at least 6 characters")

    db = get_database()
    user = db.get_user_by_email(request.email)
    if not user:
        raise HTTPException(status_code=404, detail="User not found")

    # Verify OTP again for security
    is_valid = db.verify_otp(request.email, request.otp)
    if not is_valid:
        raise HTTPException(status_code=400, detail="Invalid or expired OTP")

    hashed = hash_password(request.new_password)
    db.update_user_password(request.email, hashed)
    return {"message": "Password reset successfully"}


def _send_otp_email(to_email: str, otp: str):
    """Send OTP via SMTP (production use)."""
    import smtplib
    from email.mime.text import MIMEText
    from email.mime.multipart import MIMEMultipart

    msg = MIMEMultipart("alternative")
    msg["Subject"] = f"Sahayak AI — Your Password Reset Code: {otp}"
    msg["From"] = SMTP_USER
    msg["To"] = to_email

    html = f"""
    <html><body style="font-family: 'Inter', sans-serif; background: #0f172a; color: #e2e8f0; padding: 40px;">
        <div style="max-width: 480px; margin: 0 auto; background: #1e293b; border-radius: 16px; padding: 40px; border: 1px solid rgba(255,255,255,0.1);">
            <h1 style="color: #818cf8; margin-bottom: 8px;">🔐 Password Reset</h1>
            <p style="color: #94a3b8;">Use the code below to reset your Sahayak AI password:</p>
            <div style="background: #0f172a; border-radius: 12px; padding: 24px; text-align: center; margin: 24px 0; border: 1px solid rgba(99,102,241,0.3);">
                <span style="font-size: 36px; letter-spacing: 12px; font-weight: bold; color: #a5b4fc;">{otp}</span>
            </div>
            <p style="color: #64748b; font-size: 14px;">This code expires in 10 minutes. If you didn't request this, please ignore this email.</p>
        </div>
    </body></html>
    """
    msg.attach(MIMEText(html, "html"))

    with smtplib.SMTP(SMTP_HOST, SMTP_PORT) as server:
        server.starttls()
        server.login(SMTP_USER, SMTP_PASS)
        server.sendmail(SMTP_USER, to_email, msg.as_string())
