import os
from dotenv import load_dotenv
from langchain_openai import ChatOpenAI
from langchain_core.prompts import PromptTemplate
from langchain_core.output_parsers import StrOutputParser
from langchain_text_splitters import RecursiveCharacterTextSplitter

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

def summarize(text: str) -> dict:
    token_count = llm.get_num_tokens(text)

    if token_count < 3000:
        # Short text: single prompt
        summary = chain.invoke({"text": text})
        chain_used = "stuff"
    else:
        # Long text: split → summarize each chunk → combine
        splitter = RecursiveCharacterTextSplitter(
            chunk_size=2000, chunk_overlap=200
        )
        chunks = splitter.split_text(text)
        chunk_summaries = [chain.invoke({"text": chunk}) for chunk in chunks]
        combined = "\n\n".join(chunk_summaries)
        summary = combine_chain.invoke({"text": combined})
        chain_used = "map_reduce"

    return {
        "summary": summary,
        "chain_used": chain_used,
        "word_count_in": len(text.split()),
        "word_count_out": len(summary.split())
    }