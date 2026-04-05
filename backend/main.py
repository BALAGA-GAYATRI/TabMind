from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from dotenv import load_dotenv

from models.schemas import (
    SummarizeRequest, SummarizeResponse,
    ClassifyRequest, ClassifyResponse,
    ChatRequest, ChatResponse,
)
from services.azure_openai import AzureOpenAIService
from agents.summarizer import SummarizerAgent
from agents.classifier import ClassifierAgent
from agents.qa import QAAgent

load_dotenv()

app = FastAPI(title="TabMind API", version="0.1.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["chrome-extension://*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

ai = AzureOpenAIService()
summarizer = SummarizerAgent(ai)
classifier = ClassifierAgent(ai)
qa_agent = QAAgent(ai)


@app.get("/health")
async def health() -> dict:
    return {"status": "ok"}


@app.post("/summarize", response_model=SummarizeResponse)
async def summarize(request: SummarizeRequest) -> SummarizeResponse:
    return await summarizer.summarize(request)


@app.post("/classify", response_model=ClassifyResponse)
async def classify(request: ClassifyRequest) -> ClassifyResponse:
    return await classifier.classify(request)


@app.post("/chat", response_model=ChatResponse)
async def chat(request: ChatRequest) -> ChatResponse:
    return await qa_agent.chat(request)
