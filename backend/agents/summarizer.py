from models.schemas import SummarizeRequest, SummarizeResponse
from services.azure_openai import AzureOpenAIService


class SummarizerAgent:
    def __init__(self, ai: AzureOpenAIService) -> None:
        self.ai = ai

    async def summarize(self, request: SummarizeRequest) -> SummarizeResponse:
        prompt = (
            "Summarize this web page in exactly one sentence. "
            "Also identify its content type (e.g. Article, Documentation, Video, Shopping, Social, Tool, Other).\n"
            "Respond as JSON: {\"summary\": \"...\", \"content_type\": \"...\"}\n\n"
            f"Title: {request.title}\nURL: {request.url}\n\n{request.content[:3000]}"
        )
        import json, re
        raw = await self.ai.complete(prompt)
        cleaned = re.sub(r'^```(?:json)?\s*', '', raw.strip())
        cleaned = re.sub(r'\s*```$', '', cleaned).strip()
        try:
            data = json.loads(cleaned)
            return SummarizeResponse(
                url=request.url,
                title=request.title,
                summary=data["summary"],
                content_type=data.get("content_type"),
            )
        except (json.JSONDecodeError, KeyError):
            return SummarizeResponse(url=request.url, title=request.title, summary=cleaned)
