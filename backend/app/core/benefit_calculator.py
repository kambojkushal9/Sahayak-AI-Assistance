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

    def calculate_career_impact(
        self,
        scheme_benefits: TotalBenefitSummary = None,
        job_salary_min: float = None,
        job_salary_max: float = None,
    ) -> dict:
        """Calculate combined career impact from schemes + job earnings."""
        # Job earnings projection
        avg_salary = 0
        if job_salary_min and job_salary_max:
            avg_salary = (job_salary_min + job_salary_max) / 2
        elif job_salary_min:
            avg_salary = job_salary_min
        elif job_salary_max:
            avg_salary = job_salary_max

        # Assume 8% annual growth for salary
        salary_1yr = avg_salary
        salary_3yr = avg_salary * (1 + 0.08) ** 2  # 3rd year salary
        salary_5yr = avg_salary * (1 + 0.08) ** 4  # 5th year salary

        total_earnings_1yr = avg_salary
        total_earnings_3yr = sum(avg_salary * (1 + 0.08) ** i for i in range(3))
        total_earnings_5yr = sum(avg_salary * (1 + 0.08) ** i for i in range(5))

        # Scheme benefits
        scheme_1yr = scheme_benefits.total_1yr if scheme_benefits else 0
        scheme_3yr = scheme_benefits.total_3yr if scheme_benefits else 0
        scheme_5yr = scheme_benefits.total_5yr if scheme_benefits else 0

        # Combined
        combined_1yr = total_earnings_1yr + scheme_1yr
        combined_3yr = total_earnings_3yr + scheme_3yr
        combined_5yr = total_earnings_5yr + scheme_5yr

        return {
            "salary": {
                "annual": round(avg_salary),
                "monthly": round(avg_salary / 12),
                "year_1": round(salary_1yr),
                "year_3": round(salary_3yr),
                "year_5": round(salary_5yr),
                "total_3yr": round(total_earnings_3yr),
                "total_5yr": round(total_earnings_5yr),
            },
            "schemes": {
                "year_1": round(scheme_1yr),
                "year_3": round(scheme_3yr),
                "year_5": round(scheme_5yr),
            },
            "combined": {
                "year_1": round(combined_1yr),
                "year_3": round(combined_3yr),
                "year_5": round(combined_5yr),
            },
            "summary": self._impact_summary(avg_salary, scheme_1yr, combined_5yr),
        }

    def _impact_summary(self, salary: float, scheme_benefit: float, combined_5yr: float) -> str:
        parts = []
        if salary > 0:
            lpa = salary / 100000
            parts.append(f"You can earn ₹{lpa:.1f} LPA")
        if scheme_benefit > 0:
            parts.append(f"save ₹{scheme_benefit:,.0f}/year from schemes")
        if combined_5yr > 0:
            parts.append(f"accumulate ₹{combined_5yr/100000:.1f}L over 5 years")
        return " • ".join(parts) if parts else "Upload resume and check schemes for projections"


_calculator = None
def get_benefit_calculator() -> BenefitCalculator:
    global _calculator
    if _calculator is None: _calculator = BenefitCalculator()
    return _calculator
