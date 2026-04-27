"""Action Plan Generator: creates actionable application steps for eligible schemes."""

from app.models.schemas import ActionPlan


class ActionPlanGenerator:
    """Generates structured action plans for scheme applications."""

    def generate(self, scheme: dict, profile_missing: list[str] = None) -> ActionPlan:
        steps = []
        documents = scheme.get("documents_required", [])
        app_process = scheme.get("application_process", [])
        
        # Pre-steps: gather missing info
        if profile_missing:
            steps.append(f"📋 First, gather missing information: {', '.join(profile_missing)}")

        # Document gathering
        if documents:
            steps.append(f"📄 Collect required documents: {', '.join(documents[:3])}{'...' if len(documents) > 3 else ''}")

        # Application steps
        for i, step in enumerate(app_process, 1):
            steps.append(f"Step {i}: {step}")

        # Post-application
        steps.append("📞 Follow up on your application status after 2-3 weeks")

        # Time estimate
        time_est = self._estimate_time(scheme, profile_missing)

        # Priority based on benefit
        priority = "medium"
        amt = scheme.get("benefit_amount", 0)
        if amt >= 50000: priority = "high"
        elif amt <= 5000 and amt > 0: priority = "low"

        return ActionPlan(
            scheme_id=scheme.get("id", ""),
            scheme_name=scheme.get("name", ""),
            steps=steps,
            documents=documents,
            time_estimate=time_est,
            priority=priority,
            official_url=scheme.get("official_url", ""),
        )

    def generate_multiple(self, schemes: list[dict], profile_missing: list[str] = None) -> list[ActionPlan]:
        return [self.generate(s, profile_missing) for s in schemes]

    def _estimate_time(self, scheme: dict, missing: list[str] = None) -> str:
        base_weeks = 2
        if missing: base_weeks += len(missing)
        docs = len(scheme.get("documents_required", []))
        if docs > 5: base_weeks += 1

        online_keywords = ["gov.in", "portal", "online"]
        process = " ".join(scheme.get("application_process", [])).lower()
        if any(k in process for k in online_keywords):
            base_weeks = max(1, base_weeks - 1)

        if base_weeks <= 1: return "1 week"
        elif base_weeks <= 2: return "1-2 weeks"
        elif base_weeks <= 3: return "2-3 weeks"
        elif base_weeks <= 4: return "3-4 weeks"
        else: return "4-6 weeks"

    def format_plan_text(self, plan: ActionPlan, language: str = "en") -> str:
        if language == "hi":
            text = f"📋 **{plan.scheme_name} के लिए कार्य योजना:**\n"
            text += f"⏱️ अनुमानित समय: {plan.time_estimate}\n\n"
            for s in plan.steps:
                text += f"  {s}\n"
            if plan.official_url:
                text += f"\n🔗 आधिकारिक वेबसाइट: {plan.official_url}"
        else:
            text = f"📋 **Action Plan for {plan.scheme_name}:**\n"
            text += f"⏱️ Estimated Time: {plan.time_estimate}\n\n"
            for s in plan.steps:
                text += f"  {s}\n"
            if plan.official_url:
                text += f"\n🔗 Official Website: {plan.official_url}"
        return text


_generator = None
def get_action_plan_generator() -> ActionPlanGenerator:
    global _generator
    if _generator is None: _generator = ActionPlanGenerator()
    return _generator
