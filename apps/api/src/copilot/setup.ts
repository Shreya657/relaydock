import { PostgresSaver } from "@langchain/langgraph-checkpoint-postgres";

async function main(){
    const connString = process.env.DIRECT_URL || process.env.DATABASE_URL;
    if(!connString){
        throw new Error("Missing DIRECT_URL / DATABASE_URL")

    }
    const checkpointer=PostgresSaver.fromConnString(connString,{
        schema:"langgraph"
    })
    await checkpointer.setup()
    console.log("LangGraph PostgresSaver schema ('langgraph') initialized!")
    process.exit(0)
}

main().catch((err)=>{
    console.error(err);
    process.exit(1)
})