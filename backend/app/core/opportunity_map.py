"""Opportunity Map: aggregates location-based opportunities for interactive map display."""

from datetime import datetime


# Major Indian city coordinates for placing map markers
CITY_COORDS = {
    "delhi": {"lat": 28.6139, "lng": 77.2090},
    "new delhi": {"lat": 28.6139, "lng": 77.2090},
    "mumbai": {"lat": 19.0760, "lng": 72.8777},
    "bangalore": {"lat": 12.9716, "lng": 77.5946},
    "bengaluru": {"lat": 12.9716, "lng": 77.5946},
    "hyderabad": {"lat": 17.3850, "lng": 78.4867},
    "chennai": {"lat": 13.0827, "lng": 80.2707},
    "kolkata": {"lat": 22.5726, "lng": 88.3639},
    "pune": {"lat": 18.5204, "lng": 73.8567},
    "ahmedabad": {"lat": 23.0225, "lng": 72.5714},
    "jaipur": {"lat": 26.9124, "lng": 75.7873},
    "lucknow": {"lat": 26.8467, "lng": 80.9462},
    "chandigarh": {"lat": 30.7333, "lng": 76.7794},
    "bhopal": {"lat": 23.2599, "lng": 77.4126},
    "patna": {"lat": 25.6093, "lng": 85.1376},
    "noida": {"lat": 28.5355, "lng": 77.3910},
    "gurgaon": {"lat": 28.4595, "lng": 77.0266},
    "gurugram": {"lat": 28.4595, "lng": 77.0266},
    "indore": {"lat": 22.7196, "lng": 75.8577},
    "nagpur": {"lat": 21.1458, "lng": 79.0882},
    "coimbatore": {"lat": 11.0168, "lng": 76.9558},
    "kochi": {"lat": 9.9312, "lng": 76.2673},
    "thiruvananthapuram": {"lat": 8.5241, "lng": 76.9366},
    "visakhapatnam": {"lat": 17.6868, "lng": 83.2185},
    "bhubaneswar": {"lat": 20.2961, "lng": 85.8245},
    "dehradun": {"lat": 30.3165, "lng": 78.0322},
    "ranchi": {"lat": 23.3441, "lng": 85.3096},
    "guwahati": {"lat": 26.1445, "lng": 91.7362},
    "remote": {"lat": 20.5937, "lng": 78.9629},  # Center of India
    "india": {"lat": 20.5937, "lng": 78.9629},
}

# Sample colleges and skill centers for demonstration
SAMPLE_COLLEGES = [
    {"name": "IIT Delhi", "city": "delhi", "type": "Engineering", "courses": ["B.Tech", "M.Tech", "PhD"]},
    {"name": "IIT Bombay", "city": "mumbai", "type": "Engineering", "courses": ["B.Tech", "M.Tech"]},
    {"name": "IIT Bangalore", "city": "bangalore", "type": "Engineering", "courses": ["B.Tech", "M.Tech"]},
    {"name": "IIM Ahmedabad", "city": "ahmedabad", "type": "Management", "courses": ["MBA", "PGDM"]},
    {"name": "IIM Bangalore", "city": "bangalore", "type": "Management", "courses": ["MBA"]},
    {"name": "BITS Pilani (Hyderabad)", "city": "hyderabad", "type": "Engineering", "courses": ["B.Tech"]},
    {"name": "NIT Trichy", "city": "chennai", "type": "Engineering", "courses": ["B.Tech", "M.Tech"]},
    {"name": "Delhi University", "city": "delhi", "type": "University", "courses": ["BA", "BSc", "BCom"]},
    {"name": "Mumbai University", "city": "mumbai", "type": "University", "courses": ["BA", "BSc", "BCom"]},
    {"name": "Anna University", "city": "chennai", "type": "Engineering", "courses": ["B.Tech", "M.Tech"]},
    {"name": "Jadavpur University", "city": "kolkata", "type": "Engineering", "courses": ["B.Tech"]},
    {"name": "IIIT Hyderabad", "city": "hyderabad", "type": "IT", "courses": ["B.Tech CS", "M.Tech"]},
    {"name": "Symbiosis Pune", "city": "pune", "type": "Management", "courses": ["MBA", "BBA"]},
    {"name": "Christ University", "city": "bangalore", "type": "University", "courses": ["BA", "BBA", "BCom"]},
    {"name": "Manipal Institute", "city": "bangalore", "type": "Engineering", "courses": ["B.Tech", "MBBS"]},
]

SAMPLE_SKILL_CENTERS = [
    {"name": "PMKVY Center - Digital Skills", "city": "delhi", "skills": ["Digital Literacy", "Data Entry", "Computer Basics"]},
    {"name": "PMKVY Center - IT Training", "city": "bangalore", "skills": ["Python", "Web Development", "Cloud"]},
    {"name": "NSDC Skill Hub", "city": "mumbai", "skills": ["Sales", "Marketing", "Communication"]},
    {"name": "ITI Chandigarh", "city": "chandigarh", "skills": ["Electrician", "Plumbing", "Welding"]},
    {"name": "Skill India Center", "city": "hyderabad", "skills": ["AI/ML", "Data Science", "Cybersecurity"]},
    {"name": "NIELIT Center", "city": "chennai", "skills": ["Electronics", "VLSI", "IoT"]},
    {"name": "Skill India Center", "city": "pune", "skills": ["Manufacturing", "AutoCAD", "3D Printing"]},
    {"name": "PMKVY Center - Healthcare", "city": "lucknow", "skills": ["Nursing", "Pharmacy", "Lab Tech"]},
    {"name": "NSDC Automotive Hub", "city": "kolkata", "skills": ["Automotive Repair", "EV Technology"]},
    {"name": "Digital India Center", "city": "jaipur", "skills": ["Digital Marketing", "SEO", "Content"]},
    {"name": "Skill India Center", "city": "ahmedabad", "skills": ["Textile", "Fashion Design", "Garment"]},
    {"name": "NIELIT Center", "city": "bhopal", "skills": ["Hardware", "Networking", "Linux"]},
]


class OpportunityMapper:
    """Aggregates and geo-locates opportunities for interactive map display."""

    def _get_coords(self, location_str: str) -> dict | None:
        """Resolve a location string to lat/lng coordinates."""
        if not location_str:
            return None
        loc_lower = location_str.lower().strip()
        for city, coords in CITY_COORDS.items():
            if city in loc_lower or loc_lower in city:
                # Add small random offset to prevent marker overlap
                import random
                return {
                    "lat": coords["lat"] + random.uniform(-0.02, 0.02),
                    "lng": coords["lng"] + random.uniform(-0.02, 0.02),
                }
        return None

    def _distance_km(self, lat1: float, lng1: float, lat2: float, lng2: float) -> float:
        """Approximate distance in km using Haversine."""
        import math
        R = 6371
        dlat = math.radians(lat2 - lat1)
        dlng = math.radians(lng2 - lng1)
        a = math.sin(dlat / 2) ** 2 + math.cos(math.radians(lat1)) * math.cos(math.radians(lat2)) * math.sin(dlng / 2) ** 2
        return R * 2 * math.atan2(math.sqrt(a), math.sqrt(1 - a))

    def get_job_markers(self, jobs: list) -> list:
        """Convert job listings to map markers."""
        markers = []
        for job in jobs:
            coords = self._get_coords(job.location if hasattr(job, 'location') else job.get("location", ""))
            if not coords:
                continue
            title = job.title if hasattr(job, 'title') else job.get("title", "")
            company = job.company if hasattr(job, 'company') else job.get("company", "")
            markers.append({
                "id": f"job_{job.job_id if hasattr(job, 'job_id') else job.get('job_id', '')}",
                "type": "job",
                "title": title,
                "subtitle": company,
                "lat": coords["lat"],
                "lng": coords["lng"],
                "details": {
                    "company": company,
                    "salary_min": job.salary_min if hasattr(job, 'salary_min') else job.get("salary_min"),
                    "salary_max": job.salary_max if hasattr(job, 'salary_max') else job.get("salary_max"),
                    "match_score": job.match_score if hasattr(job, 'match_score') else job.get("match_score", 0),
                    "apply_link": job.apply_link if hasattr(job, 'apply_link') else job.get("apply_link", ""),
                    "category": job.category if hasattr(job, 'category') else job.get("category", ""),
                },
                "color": "#2997ff",
            })
        return markers

    def get_scheme_markers(self, schemes: list) -> list:
        """Convert schemes to map markers — placed at state capitals or national level."""
        markers = []
        state_coords = {
            "national": {"lat": 28.6139, "lng": 77.2090},
            "maharashtra": {"lat": 19.0760, "lng": 72.8777},
            "karnataka": {"lat": 12.9716, "lng": 77.5946},
            "tamil nadu": {"lat": 13.0827, "lng": 80.2707},
            "uttar pradesh": {"lat": 26.8467, "lng": 80.9462},
            "west bengal": {"lat": 22.5726, "lng": 88.3639},
            "rajasthan": {"lat": 26.9124, "lng": 75.7873},
            "gujarat": {"lat": 23.0225, "lng": 72.5714},
        }
        import random

        for i, scheme in enumerate(schemes):
            # Place national schemes at Delhi, state schemes at their capitals
            scope = scheme.get("scope", "national").lower()
            coords = state_coords.get(scope, state_coords["national"])
            markers.append({
                "id": f"scheme_{scheme.get('id', i)}",
                "type": "scheme",
                "title": scheme.get("name", "Government Scheme"),
                "subtitle": ", ".join(scheme.get("category", ["Government"])),
                "lat": coords["lat"] + random.uniform(-0.03, 0.03),
                "lng": coords["lng"] + random.uniform(-0.03, 0.03),
                "details": {
                    "benefits": scheme.get("benefits", [])[:3],
                    "category": scheme.get("category", []),
                    "eligibility_summary": scheme.get("description", "")[:200],
                },
                "color": "#30d158",
            })
        return markers

    def get_college_markers(self) -> list:
        """Return sample college markers."""
        markers = []
        for i, college in enumerate(SAMPLE_COLLEGES):
            coords = CITY_COORDS.get(college["city"])
            if not coords:
                continue
            import random
            markers.append({
                "id": f"college_{i}",
                "type": "college",
                "title": college["name"],
                "subtitle": college["type"],
                "lat": coords["lat"] + random.uniform(-0.01, 0.01),
                "lng": coords["lng"] + random.uniform(-0.01, 0.01),
                "details": {
                    "type": college["type"],
                    "courses": college["courses"],
                    "city": college["city"].title(),
                },
                "color": "#ffd60a",
            })
        return markers

    def get_skill_center_markers(self) -> list:
        """Return sample skill center markers."""
        markers = []
        for i, center in enumerate(SAMPLE_SKILL_CENTERS):
            coords = CITY_COORDS.get(center["city"])
            if not coords:
                continue
            import random
            markers.append({
                "id": f"skill_{i}",
                "type": "skill_center",
                "title": center["name"],
                "subtitle": ", ".join(center["skills"][:2]),
                "lat": coords["lat"] + random.uniform(-0.01, 0.01),
                "lng": coords["lng"] + random.uniform(-0.01, 0.01),
                "details": {
                    "skills": center["skills"],
                    "city": center["city"].title(),
                },
                "color": "#bf5af2",
            })
        return markers

    async def get_all_opportunities(
        self,
        categories: list[str] = None,
        center_lat: float = None,
        center_lng: float = None,
        radius_km: float = 500,
        user_skills: list[str] = None,
    ) -> dict:
        """Aggregate all opportunities for the map."""
        from app.core.jobs import get_job_fetcher
        from app.core.rag import get_rag_pipeline

        allowed = set(categories or ["job", "scheme", "college", "skill_center"])
        all_markers = []

        # Jobs
        if "job" in allowed:
            try:
                fetcher = get_job_fetcher()
                result = await fetcher.search_jobs(skills=user_skills or [], per_page=15)
                job_markers = self.get_job_markers(result.get("jobs", []))
                all_markers.extend(job_markers)
            except Exception as e:
                print(f"[Map] Job fetch error: {e}")

        # Schemes
        if "scheme" in allowed:
            try:
                rag = get_rag_pipeline()
                schemes = rag.get_all_schemes()
                scheme_markers = self.get_scheme_markers(schemes)
                all_markers.extend(scheme_markers)
            except Exception as e:
                print(f"[Map] Scheme fetch error: {e}")

        # Colleges
        if "college" in allowed:
            all_markers.extend(self.get_college_markers())

        # Skill Centers
        if "skill_center" in allowed:
            all_markers.extend(self.get_skill_center_markers())

        # Filter by radius if center provided
        if center_lat is not None and center_lng is not None:
            all_markers = [
                m for m in all_markers
                if self._distance_km(center_lat, center_lng, m["lat"], m["lng"]) <= radius_km
            ]

        # Summary
        type_counts = {}
        for m in all_markers:
            type_counts[m["type"]] = type_counts.get(m["type"], 0) + 1

        return {
            "markers": all_markers,
            "total": len(all_markers),
            "counts": type_counts,
            "categories": [
                {"id": "job", "label": "Jobs", "color": "#2997ff", "icon": "briefcase"},
                {"id": "scheme", "label": "Schemes", "color": "#30d158", "icon": "shield"},
                {"id": "college", "label": "Colleges", "color": "#ffd60a", "icon": "graduation-cap"},
                {"id": "skill_center", "label": "Skill Centers", "color": "#bf5af2", "icon": "zap"},
            ],
        }


# Singleton
_mapper = None


def get_opportunity_mapper() -> OpportunityMapper:
    global _mapper
    if _mapper is None:
        _mapper = OpportunityMapper()
    return _mapper
