"""Job Fetcher: integrates with Adzuna, JSearch, and Remotive APIs to search and match jobs."""

import httpx
import hashlib
import time
from datetime import datetime
from app.config import (
    ADZUNA_APP_ID, ADZUNA_APP_KEY, ADZUNA_BASE_URL, ADZUNA_COUNTRY,
    JSEARCH_API_KEY, JSEARCH_BASE_URL, REMOTIVE_ENABLED,
)
from app.models.schemas import JobListing


# Common tech/professional skills for matching
SKILL_KEYWORDS = {
    "python", "javascript", "react", "nodejs", "java", "sql", "html", "css",
    "typescript", "django", "flask", "fastapi", "angular", "vue", "mongodb",
    "postgresql", "mysql", "aws", "azure", "gcp", "docker", "kubernetes",
    "git", "linux", "machine learning", "deep learning", "data science",
    "tensorflow", "pytorch", "nlp", "computer vision", "ai", "devops",
    "ci/cd", "agile", "scrum", "project management", "communication",
    "leadership", "excel", "power bi", "tableau", "figma", "photoshop",
    "ui/ux", "marketing", "sales", "accounting", "finance", "hr",
    "mechanical", "electrical", "civil", "autocad", "solidworks",
    "c++", "c#", ".net", "ruby", "php", "swift", "kotlin", "go", "rust",
    "blockchain", "cybersecurity", "networking", "cloud computing",
}

# Simple in-memory cache with TTL
_job_cache: dict = {}
_CACHE_TTL = 300  # 5 minutes


class JobFetcher:
    """Fetches and ranks jobs from multiple APIs with weighted scoring."""

    def __init__(self):
        self.app_id = ADZUNA_APP_ID
        self.app_key = ADZUNA_APP_KEY
        self.base_url = ADZUNA_BASE_URL
        self.country = ADZUNA_COUNTRY

    def _has_adzuna_credentials(self) -> bool:
        return bool(self.app_id and self.app_key
                     and self.app_id != "your_adzuna_app_id_here"
                     and self.app_key != "your_adzuna_app_key_here")

    def _has_jsearch_credentials(self) -> bool:
        return bool(JSEARCH_API_KEY and JSEARCH_API_KEY != "your_rapidapi_key_here")

    def _get_cache_key(self, query: str, skills: list, location: str, page: int) -> str:
        raw = f"{query}|{'|'.join(sorted(skills or []))}|{location}|{page}"
        return hashlib.md5(raw.encode()).hexdigest()

    def _get_cached(self, key: str) -> dict | None:
        if key in _job_cache:
            entry = _job_cache[key]
            if time.time() - entry["ts"] < _CACHE_TTL:
                return entry["data"]
            del _job_cache[key]
        return None

    def _set_cache(self, key: str, data: dict):
        _job_cache[key] = {"data": data, "ts": time.time()}
        # Evict old entries (keep max 50)
        if len(_job_cache) > 50:
            oldest = min(_job_cache, key=lambda k: _job_cache[k]["ts"])
            del _job_cache[oldest]

    async def search_jobs(
        self,
        query: str = "",
        skills: list[str] = None,
        location: str = None,
        page: int = 1,
        per_page: int = 10,
    ) -> dict:
        """Search jobs via available APIs, with caching and fallback chain."""
        cache_key = self._get_cache_key(query, skills, location, page)
        cached = self._get_cached(cache_key)
        if cached:
            return cached

        # API fallback chain: Adzuna → JSearch → Remotive → Mock
        result = None

        if self._has_adzuna_credentials():
            result = await self._search_adzuna(query, skills, location, page, per_page)

        if not result and self._has_jsearch_credentials():
            result = await self._search_jsearch(query, skills, location, page, per_page)

        if not result and REMOTIVE_ENABLED:
            result = await self._search_remotive(query, skills, location, page, per_page)

        if not result:
            result = self._mock_search(query, skills, location, page, per_page)

        # Apply weighted scoring
        if result and result.get("jobs"):
            result["jobs"] = self._apply_weighted_scoring(result["jobs"], skills or [], location)

        self._set_cache(cache_key, result)
        return result

    # ──── Adzuna API ────

    async def _search_adzuna(self, query, skills, location, page, per_page) -> dict | None:
        search_parts = []
        if query:
            search_parts.append(query)
        if skills:
            search_parts.append(" ".join(skills[:5]))
        search_query = " ".join(search_parts) or "developer"

        params = {
            "app_id": self.app_id,
            "app_key": self.app_key,
            "results_per_page": per_page,
            "page": page,
            "what": search_query,
            "content-type": "application/json",
        }
        if location:
            params["where"] = location

        url = f"{self.base_url}/jobs/{self.country}/search/{page}"

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(url, params=params)
                resp.raise_for_status()
                data = resp.json()

            jobs = [self._parse_adzuna_result(item, skills or []) for item in data.get("results", [])]
            return {
                "jobs": jobs,
                "total": data.get("count", 0),
                "page": page,
                "per_page": per_page,
                "query_used": search_query,
            }
        except Exception as e:
            print(f"[Adzuna API Error] {e}")
            return None

    def _parse_adzuna_result(self, item: dict, user_skills: list[str]) -> JobListing:
        title = item.get("title", "")
        description = item.get("description", "")
        company = item.get("company", {}).get("display_name", "Unknown")
        location = item.get("location", {}).get("display_name", "India")
        salary_min = item.get("salary_min")
        salary_max = item.get("salary_max")
        job_text = f"{title} {description}".lower()
        matched, missing = self._calculate_skill_match(user_skills, job_text)
        match_score = len(matched) / max(len(user_skills), 1) if user_skills else 0.5
        redirect_url = item.get("redirect_url", "")
        job_id = item.get("id", hashlib.md5(redirect_url.encode()).hexdigest()[:12])

        return JobListing(
            job_id=str(job_id), title=title.strip(), company=company, location=location,
            description=description[:500], salary_min=salary_min, salary_max=salary_max,
            salary_currency="INR", apply_link=redirect_url, source="adzuna",
            match_score=round(min(match_score, 1.0), 2), matched_skills=matched,
            missing_skills=missing, category=item.get("category", {}).get("label", ""),
            created_at=item.get("created", ""),
        )

    # ──── JSearch API ────

    async def _search_jsearch(self, query, skills, location, page, per_page) -> dict | None:
        search_parts = []
        if query:
            search_parts.append(query)
        if skills:
            search_parts.append(" ".join(skills[:3]))
        search_query = " ".join(search_parts) or "developer"

        if location:
            search_query += f" in {location}"
        else:
            search_query += " in India"

        headers = {
            "X-RapidAPI-Key": JSEARCH_API_KEY,
            "X-RapidAPI-Host": "jsearch.p.rapidapi.com",
        }
        params = {
            "query": search_query,
            "page": str(page),
            "num_pages": "1",
        }

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(f"{JSEARCH_BASE_URL}/search", headers=headers, params=params)
                resp.raise_for_status()
                data = resp.json()

            jobs = []
            for item in data.get("data", [])[:per_page]:
                job_text = f"{item.get('job_title', '')} {item.get('job_description', '')}".lower()
                matched, missing = self._calculate_skill_match(skills or [], job_text)
                match_score = len(matched) / max(len(skills or []), 1) if skills else 0.5

                jobs.append(JobListing(
                    job_id=item.get("job_id", "")[:20],
                    title=item.get("job_title", ""),
                    company=item.get("employer_name", "Unknown"),
                    location=f"{item.get('job_city', '')}, {item.get('job_country', 'India')}".strip(", "),
                    description=(item.get("job_description", "") or "")[:500],
                    salary_min=item.get("job_min_salary"),
                    salary_max=item.get("job_max_salary"),
                    salary_currency=item.get("job_salary_currency", "INR"),
                    apply_link=item.get("job_apply_link", ""),
                    source="jsearch",
                    match_score=round(min(match_score, 1.0), 2),
                    matched_skills=matched,
                    missing_skills=missing,
                    category=item.get("job_employment_type", ""),
                    created_at=item.get("job_posted_at_datetime_utc", ""),
                ))

            return {
                "jobs": jobs,
                "total": len(jobs),
                "page": page,
                "per_page": per_page,
                "query_used": search_query,
            }
        except Exception as e:
            print(f"[JSearch API Error] {e}")
            return None

    # ──── Remotive API ────

    async def _search_remotive(self, query, skills, location, page, per_page) -> dict | None:
        search_query = query or " ".join(skills[:3]) if skills else "developer"

        try:
            async with httpx.AsyncClient(timeout=15.0) as client:
                resp = await client.get(
                    "https://remotive.com/api/remote-jobs",
                    params={"search": search_query, "limit": per_page},
                )
                resp.raise_for_status()
                data = resp.json()

            jobs = []
            for item in data.get("jobs", [])[:per_page]:
                job_text = f"{item.get('title', '')} {item.get('description', '')}".lower()
                matched, missing = self._calculate_skill_match(skills or [], job_text)
                match_score = len(matched) / max(len(skills or []), 1) if skills else 0.5

                jobs.append(JobListing(
                    job_id=str(item.get("id", "")),
                    title=item.get("title", ""),
                    company=item.get("company_name", "Unknown"),
                    location=item.get("candidate_required_location", "Remote"),
                    description=(item.get("description", "") or "")[:500],
                    apply_link=item.get("url", ""),
                    source="remotive",
                    match_score=round(min(match_score, 1.0), 2),
                    matched_skills=matched,
                    missing_skills=missing,
                    category=item.get("category", ""),
                    created_at=item.get("publication_date", ""),
                ))

            return {
                "jobs": jobs,
                "total": len(jobs),
                "page": page,
                "per_page": per_page,
                "query_used": search_query,
            }
        except Exception as e:
            print(f"[Remotive API Error] {e}")
            return None

    # ──── Weighted Scoring ────

    def _apply_weighted_scoring(self, jobs: list[JobListing], user_skills: list[str], user_location: str = None) -> list[JobListing]:
        """Apply the weighted scoring formula to all jobs."""
        for job in jobs:
            job_text = f"{job.title} {job.description}".lower()

            # Skill match (0-1)
            if user_skills:
                matched_count = sum(1 for s in user_skills if s.lower() in job_text)
                skill_match = matched_count / len(user_skills)
            else:
                skill_match = 0.5

            # Location match (0-1)
            location_match = 0.5
            if user_location and job.location:
                if user_location.lower() in job.location.lower():
                    location_match = 1.0
                elif "remote" in job.location.lower():
                    location_match = 0.8

            # Experience match — approximate from title keywords (0-1)
            experience_match = 0.6
            title_lower = job.title.lower()
            if any(w in title_lower for w in ["intern", "fresher", "trainee", "junior"]):
                experience_match = 0.9  # Good for newcomers
            elif any(w in title_lower for w in ["senior", "lead", "principal", "staff"]):
                experience_match = 0.3  # May be too senior
            elif any(w in title_lower for w in ["manager", "director", "head", "vp"]):
                experience_match = 0.2

            # Relevance — based on job having salary, company info etc. (0-1)
            relevance = 0.5
            if job.salary_min or job.salary_max:
                relevance += 0.2
            if job.company and job.company != "Unknown":
                relevance += 0.15
            if job.apply_link:
                relevance += 0.15
            relevance = min(relevance, 1.0)

            # Weighted formula
            final_score = (
                skill_match * 0.5 +
                location_match * 0.2 +
                experience_match * 0.2 +
                relevance * 0.1
            )

            job.match_score = round(min(final_score, 0.99), 2)

        jobs.sort(key=lambda j: j.match_score, reverse=True)
        return jobs

    # ──── Skill Matching ────

    def _calculate_skill_match(self, user_skills: list[str], job_text: str) -> tuple:
        if not user_skills:
            return [], []
        matched, missing = [], []
        job_lower = job_text.lower()
        for skill in user_skills:
            if skill.lower() in job_lower:
                matched.append(skill)
            else:
                missing.append(skill)
        job_required = [kw for kw in SKILL_KEYWORDS if kw in job_lower and kw.lower() not in [s.lower() for s in user_skills]]
        return matched, job_required[:5]

    def match_jobs_to_profile(self, jobs: list[JobListing], profile: dict) -> list[JobListing]:
        """Re-rank jobs based on user profile (location, occupation)."""
        user_state = (profile.get("state") or "").lower()
        user_occ = (profile.get("occupation") or "").lower()
        for job in jobs:
            boost = 0.0
            if user_state and user_state in job.location.lower():
                boost += 0.15
            if user_occ and user_occ in job.title.lower():
                boost += 0.1
            job.match_score = round(min(job.match_score + boost, 1.0), 2)
        jobs.sort(key=lambda j: j.match_score, reverse=True)
        return jobs

    # ──── Mock Data ────

    def _mock_search(self, query, skills, location, page, per_page) -> dict:
        """Return realistic mock job data when no API keys are configured."""
        mock_jobs = [
            {"title": "Full Stack Developer", "company": "TCS Digital", "location": "Bangalore, India",
             "salary_min": 600000, "salary_max": 1200000, "category": "IT Jobs",
             "description": "Looking for a Full Stack Developer proficient in React, Node.js, Python, and SQL. Experience with cloud platforms (AWS/Azure) preferred.",
             "career_url": "https://ibegin.tcs.com/iBegin/jobs/search"},
            {"title": "Data Scientist", "company": "Wipro AI Labs", "location": "Hyderabad, India",
             "salary_min": 800000, "salary_max": 1500000, "category": "IT Jobs",
             "description": "Seeking a Data Scientist with expertise in Python, machine learning, TensorFlow, and data visualization. Strong statistics background required.",
             "career_url": "https://careers.wipro.com/careers-home/jobs"},
            {"title": "Frontend Developer", "company": "Infosys BPM", "location": "Pune, India",
             "salary_min": 500000, "salary_max": 1000000, "category": "IT Jobs",
             "description": "Frontend Developer role requiring React.js, TypeScript, HTML, CSS, and UI/UX design skills. Experience with Figma preferred.",
             "career_url": "https://career.infosys.com/joblist"},
            {"title": "DevOps Engineer", "company": "HCLTech", "location": "Noida, India",
             "salary_min": 700000, "salary_max": 1400000, "category": "IT Jobs",
             "description": "DevOps Engineer with Docker, Kubernetes, CI/CD, AWS, and Linux expertise. Strong scripting (Python/Bash) skills needed.",
             "career_url": "https://www.hcltech.com/careers"},
            {"title": "Marketing Analyst", "company": "Flipkart", "location": "Bangalore, India",
             "salary_min": 450000, "salary_max": 900000, "category": "Marketing",
             "description": "Marketing Analyst with expertise in Excel, Power BI, SQL, and digital marketing. Experience with A/B testing and analytics tools.",
             "career_url": "https://www.flipkartcareers.com/#!/joblist"},
            {"title": "Mechanical Design Engineer", "company": "Tata Motors", "location": "Pune, India",
             "salary_min": 500000, "salary_max": 1000000, "category": "Engineering",
             "description": "Mechanical Design Engineer proficient in AutoCAD, SolidWorks, and 3D modeling. Knowledge of manufacturing processes required.",
             "career_url": "https://www.tatamotors.com/careers/"},
            {"title": "Backend Developer", "company": "Razorpay", "location": "Bangalore, India",
             "salary_min": 900000, "salary_max": 1800000, "category": "IT Jobs",
             "description": "Backend Developer with Python, FastAPI, PostgreSQL, and microservices experience. Familiarity with payment systems is a plus.",
             "career_url": "https://razorpay.com/careers/"},
            {"title": "AI/ML Engineer", "company": "Google India", "location": "Bangalore, India",
             "salary_min": 2000000, "salary_max": 4000000, "category": "IT Jobs",
             "description": "AI/ML Engineer with deep learning, NLP, PyTorch/TensorFlow, and Python expertise. PhD or publications in ML preferred.",
             "career_url": "https://careers.google.com/jobs/results/"},
            {"title": "Business Analyst", "company": "Deloitte India", "location": "Mumbai, India",
             "salary_min": 600000, "salary_max": 1200000, "category": "Consulting",
             "description": "Business Analyst with Excel, SQL, Tableau, and project management skills. Strong communication and stakeholder management.",
             "career_url": "https://apply.deloitte.com/careers/SearchJobs"},
            {"title": "Cybersecurity Analyst", "company": "Accenture", "location": "Hyderabad, India",
             "salary_min": 700000, "salary_max": 1300000, "category": "IT Jobs",
             "description": "Cybersecurity Analyst with networking, Linux, cloud security, and incident response skills. CISSP/CEH certification preferred.",
             "career_url": "https://www.accenture.com/in-en/careers/jobsearch"},
            {"title": "Cloud Solutions Architect", "company": "Amazon India", "location": "Bangalore, India",
             "salary_min": 2500000, "salary_max": 5000000, "category": "IT Jobs",
             "description": "Cloud Solutions Architect with AWS, Docker, Kubernetes, and microservices expertise. Experience designing scalable distributed systems.",
             "career_url": "https://www.amazon.jobs/en/locations/india"},
            {"title": "Product Manager", "company": "Swiggy", "location": "Bangalore, India",
             "salary_min": 1500000, "salary_max": 3000000, "category": "Product",
             "description": "Product Manager with agile, analytics, user research, and strategy skills. Exp with consumer mobile apps preferred.",
             "career_url": "https://careers.swiggy.com/"},
        ]

        filtered = mock_jobs
        if query:
            q_lower = query.lower()
            filtered = [j for j in filtered if q_lower in j["title"].lower() or q_lower in j["description"].lower()]
        if location:
            loc_lower = location.lower()
            filtered = [j for j in filtered if loc_lower in j["location"].lower()]
        if not filtered:
            filtered = mock_jobs[:5]

        result_jobs = []
        for i, job in enumerate(filtered):
            job_text = f"{job['title']} {job['description']}".lower()
            matched, missing = self._calculate_skill_match(skills or [], job_text)
            match_score = len(matched) / max(len(skills or []), 1) if skills else 0.5 + (0.05 * (len(filtered) - i))
            match_score = round(min(match_score, 0.98), 2)

            result_jobs.append(JobListing(
                job_id=f"mock_{i+1}", title=job["title"], company=job["company"],
                location=job["location"], description=job["description"],
                salary_min=job["salary_min"], salary_max=job["salary_max"],
                salary_currency="INR", apply_link=job["career_url"], source="mock",
                match_score=match_score, matched_skills=matched, missing_skills=missing[:5],
                category=job["category"], created_at=datetime.now().isoformat(),
            ))

        result_jobs.sort(key=lambda j: j.match_score, reverse=True)
        start = (page - 1) * per_page
        paginated = result_jobs[start:start + per_page]

        return {
            "jobs": paginated, "total": len(result_jobs),
            "page": page, "per_page": per_page,
            "query_used": query or "all jobs",
        }


# Singleton
_fetcher = None


def get_job_fetcher() -> JobFetcher:
    global _fetcher
    if _fetcher is None:
        _fetcher = JobFetcher()
    return _fetcher
