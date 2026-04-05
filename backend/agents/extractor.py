"""
Extractor agent — post-processes raw DOM text from the content script.
Cleans noise (nav, footer boilerplate) and extracts the main readable content.
"""
from services.azure_openai import AzureOpenAIService


class ExtractorAgent:
    def __init__(self, ai: AzureOpenAIService) -> None:
        self.ai = ai

    async def extract_main_content(self, raw_text: str, url: str) -> str:
        prompt = (
            "Extract only the main readable content from this raw page text. "
            "Remove navigation, ads, footers, and boilerplate. Return plain text only.\n\n"
            f"URL: {url}\n\n{raw_text[:5000]}"
        )
        return await self.ai.complete(prompt)
