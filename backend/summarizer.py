import os
import json
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_text_splitters import RecursiveCharacterTextSplitter
from typing import AsyncGenerator

load_dotenv()

llm = ChatOpenAI(
    model="gpt-4o-mini",
    temperature=0,
    openai_api_key=os.getenv("OPENAI_API_KEY")
)

SUMMARY_PROMPT = PromptTemplate.from_template(
    "Write a concise summary of the following text:\n\n{text}\n\nSUMMARY:"
)

COMBINE_PROMPT = PromptTemplate.from_template(
    "Combine these summaries into one concise final summary:\n\n{text}\n\nFINAL SUMMARY:"
)

chain = SUMMARY_PROMPT | llm | StrOutputParser()
combine_chain = COMBINE_PROMPT | llm | StrOutputParser()


def _sse(event_type: str, **kwargs) -> str:
    return f"data: {json.dumps({'type': event_type, **kwargs})}\n\n"


async def summarize_stream(text: str) -> AsyncGenerator[str, None]:
    token_count = llm.get_num_tokens(text)
    word_count_in = len(text.split())

    if token_count < 3000:
        collected: list[str] = []
        async for token in chain.astream({"text": text}):
            collected.append(token)
            yield _sse("token", content=token)
        summary = "".join(collected)
        chain_used = "stuff"
    else:
        splitter = RecursiveCharacterTextSplitter(chunk_size=2000, chunk_overlap=200)
        chunks = splitter.split_text(text)

        chunk_summaries: list[str] = []
        for i, chunk in enumerate(chunks):
            yield _sse("status", content=f"Summarizing chunk {i + 1} of {len(chunks)}...")
            chunk_summary = await chain.ainvoke({"text": chunk})
            chunk_summaries.append(chunk_summary)

        yield _sse("status", content="Combining summaries...")
        combined = "\n\n".join(chunk_summaries)
        collected = []
        async for token in combine_chain.astream({"text": combined}):
            collected.append(token)
            yield _sse("token", content=token)
        summary = "".join(collected)
        chain_used = "map_reduce"

    yield _sse(
        "done",
        chain_used=chain_used,
        word_count_in=word_count_in,
        word_count_out=len(summary.split()),
    )
