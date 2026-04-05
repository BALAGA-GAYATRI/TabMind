"""
Connector agent — finds semantic relationships and shared themes across tabs.
"""
from models.schemas import SummarizeResponse
from services.azure_openai import AzureOpenAIService


class ConnectorAgent:
    def __init__(self, ai: AzureOpenAIService) -> None:
        self.ai = ai

    async def find_connections(self, tabs: list[SummarizeResponse]) -> dict:
        tab_list = "\n".join(f"- {t.title}: {t.summary}" for t in tabs)
        prompt = (
            "Identify meaningful connections and shared themes between these browser tabs. "
            "Return JSON: {\"connections\": [{\"theme\": \"...\", \"urls\": [...]}]}\n\n"
            f"{tab_list}"
        )
        import json
        raw = await self.ai.complete(prompt)
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            return {"connections": []}
