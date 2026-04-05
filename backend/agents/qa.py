from models.schemas import ChatRequest, ChatResponse
from services.azure_openai import AzureOpenAIService


class QAAgent:
    def __init__(self, ai: AzureOpenAIService) -> None:
        self.ai = ai

    async def chat(self, request: ChatRequest) -> ChatResponse:
        system = (
            "You are a helpful assistant. Answer questions based on the provided page content. "
            "Be concise and cite specific parts of the page when relevant. "
            "When listing items, events, or summaries, always use markdown bullet points (- item) "
            "with bold headers (**Header**) for categories. Never use inline numbered lists.\n\n"
            f"Page URL: {request.url}\n\nPage content:\n{request.content[:4000]}"
        )
        messages: list[dict] = [{"role": "system", "content": system}]
        for msg in request.history:
            messages.append({"role": msg.role, "content": msg.content})
        messages.append({"role": "user", "content": request.message})

        reply = await self.ai.chat(messages)
        return ChatResponse(reply=reply)
