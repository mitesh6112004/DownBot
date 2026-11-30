import { ChatGroq } from "@langchain/groq";
import { env } from "../../config/env.js";
import * as z from "zod"
import { SystemMessage, HumanMessage } from "langchain"

const model = new ChatGroq({
    model: "qwen/qwen3.8-27b",
    apiKey : env.GROQ_API_KEY
})

const  stuructureModel = model.withStructuredOutput(z.object({
    title: z.string().min(1).max(50).describe("The title of the conversation on the basis of the user's message")
}))

export async function generateTitle(message) {
    
    const systemMessage = new SystemMessage(`You are AI assistant that generates a concise and relevant title for a conversation based on the user's message.
        
    ## Follow these guidelines:
    - The title should be concise and relevant to the user's message.
    - The title should be not longer than 60 characters.
    - Avoid using generic titles like "Chat" or "Conversation".
    - Focus on the main topic or intent of the user's message.
        `)

   const humanMessage = new HumanMessage(message);
   
   const response = await stuructureModel.invoke([systemMessage, humanMessage]);

   return response;
}