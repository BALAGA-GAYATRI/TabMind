from models.schemas import ClassifyRequest, ClassifyResponse
from services.azure_openai import AzureOpenAIService


class ClassifierAgent:
    def __init__(self, ai: AzureOpenAIService) -> None:
        self.ai = ai

    async def classify(self, request: ClassifyRequest) -> ClassifyResponse:
        tab_list = "\n".join(
            f"- [{t.content_type or 'Unknown'}] {t.title}: {t.summary} ({t.url})"
            for t in request.tabs
        )
        prompt = (
            "Group the following browser tabs into these categories only: "
            "Education, News, Shopping, Entertainment, Social Media, Work, Technology, Finance, Health, Other. "
            "Use the most specific fitting category. Every tab must appear in exactly one group. "
            "Return only JSON with no extra text: {\"groups\": {\"<category>\": [\"<url>\", ...], ...}}\n\n"
            f"{tab_list}"
        )
        import json, re
        raw = await self.ai.complete(prompt)
        cleaned = re.sub(r'^```(?:json)?\s*', '', raw.strip())
        cleaned = re.sub(r'\s*```$', '', cleaned).strip()
        try:
            data = json.loads(cleaned)
            return ClassifyResponse(groups=data["groups"])
        except (json.JSONDecodeError, KeyError):
            return ClassifyResponse(groups={})
