import os
from openai import AsyncAzureOpenAI


class AzureOpenAIService:
    def __init__(self) -> None:
        self.client = AsyncAzureOpenAI(
            azure_endpoint=os.environ["AZURE_OPENAI_ENDPOINT"],
            api_key=os.environ["AZURE_OPENAI_API_KEY"],
            api_version=os.environ.get("AZURE_OPENAI_API_VERSION", "2024-08-01-preview"),
        )
        self.deployment = os.environ["AZURE_OPENAI_DEPLOYMENT"]

    async def complete(self, prompt: str) -> str:
        response = await self.client.chat.completions.create(
            model=self.deployment,
            messages=[{"role": "user", "content": prompt}],
        )
        return response.choices[0].message.content or ""

    async def chat(self, messages: list[dict]) -> str:
        response = await self.client.chat.completions.create(
            model=self.deployment,
            messages=messages,
        )
        return response.choices[0].message.content or ""
