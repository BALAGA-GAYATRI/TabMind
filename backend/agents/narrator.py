"""
Narrator agent — generates a human-readable narrative summary for a group of related tabs.
"""
from models.schemas import SummarizeResponse
from services.azure_openai import AzureOpenAIService


class NarratorAgent:
    def __init__(self, ai: AzureOpenAIService) -> None:
        self.ai = ai

    async def narrate(self, tabs: list[SummarizeResponse], group_name: str) -> str:
        tab_list = "\n".join(f"- {t.title}: {t.summary}" for t in tabs)
        prompt = (
            f"Write a 2-3 sentence narrative describing what the user is working on "
            f"based on this group of '{group_name}' tabs. Be insightful and conversational.\n\n"
            f"{tab_list}"
        )
        return await self.ai.complete(prompt)
