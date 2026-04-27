"""Benefit Calculator: projects financial benefits across eligible schemes."""

from app.models.schemas import BenefitSummary, TotalBenefitSummary


class BenefitCalculator:
    """Calculates projected financial benefits for eligible schemes."""

    def calculate_single(self, scheme: dict) -> BenefitSummary:
        amount = scheme.get("benefit_amount", 0)
        btype = scheme.get("benefit_type", "unknown")
        duration = scheme.get("benefit_duration_years")
        p1, p3, p5 = 0, 0, 0

        if amount > 0:
            if btype == "yearly":
                p1, p3, p5 = amount, amount * 3, amount * 5
            elif btype == "monthly":
                p1, p3, p5 = amount * 12, amount * 36, amount * 60
            elif btype in ("one_time", "loan", "subsidy", "insurance_cover"):
                p1 = p3 = p5 = amount
            else:
                p1 = p3 = p5 = amount

        if duration:
            if duration < 5: p5 = min(p5, p1 * duration)
            if duration < 3: p3 = min(p3, p1 * duration)

        return BenefitSummary(scheme_id=scheme.get("id", ""), scheme_name=scheme.get("name", ""),
            benefit_amount=amount, benefit_type=btype, projected_1yr=p1, projected_3yr=p3, projected_5yr=p5)

    def calculate_total(self, schemes: list[dict]) -> TotalBenefitSummary:
        benefits = [self.calculate_single(s) for s in schemes]
        t1 = sum(b.projected_1yr for b in benefits)
        t3 = sum(b.projected_3yr for b in benefits)
        t5 = sum(b.projected_5yr for b in benefits)
        summary = f"You can potentially receive ₹{t1:,.0f}/year and up to ₹{t5:,.0f} over 5 years from {len(schemes)} scheme(s)." if t1 > 0 else "No quantifiable benefits available."
        return TotalBenefitSummary(total_1yr=t1, total_3yr=t3, total_5yr=t5, scheme_benefits=benefits, summary_text=summary)

    def generate_benefit_text(self, summary: TotalBenefitSummary, language: str = "en") -> str:
        if not summary.scheme_benefits: return ""
        if language == "hi":
            text = f"💰 **आपके कुल अनुमानित लाभ:**\n  • 1 वर्ष: ₹{summary.total_1yr:,.0f}\n  • 3 वर्ष: ₹{summary.total_3yr:,.0f}\n  • 5 वर्ष: ₹{summary.total_5yr:,.0f}\n"
        else:
            text = f"💰 **Your Estimated Total Benefits:**\n  • 1 Year: ₹{summary.total_1yr:,.0f}\n  • 3 Years: ₹{summary.total_3yr:,.0f}\n  • 5 Years: ₹{summary.total_5yr:,.0f}\n"
        for b in summary.scheme_benefits:
            if b.benefit_amount > 0:
                text += f"  • {b.scheme_name}: ₹{b.benefit_amount:,.0f} ({b.benefit_type})\n"
        return text.strip()


_calculator = None
def get_benefit_calculator() -> BenefitCalculator:
    global _calculator
    if _calculator is None: _calculator = BenefitCalculator()
    return _calculator
