import { AppError } from "../utils/AppError.js";
import { sendSuccess } from "../utils/apiResponse.js";
import { generateTitle } from "../services/ai/ai-title.service.js";
import {
  createConversation,
  findConversationByIdAndUser,
  findConversationsByUser,
} from "../DAO/conversation.dao.js";
import model from "../services/ai/main.service.js";
import { findMessagesByConversation, createMessage } from "../DAO/message.dao.js";
import { AIMessage, HumanMessage, SystemMessage } from "langchain";
import { MCPAdapter } from "@langchain/mcp-adapters";
import { createAgent } from "langchain";
import { env } from "../config/env.js";


const adapter = new MCPAdapter({
  mcpServers: {
    tavily: {
    transport : "http",
    url: env.TAVILY_URL,
    },
  },
});

const tools = await adapter.getTools();

export async function handleMessage(req, res, next) {
  const { content, conversation: conversationId } = req.body;
  const user = req.user;

  let conversation = null;

  if (!conversationId) {
    const { title } = await generateTitle(content);
    conversation = await createConversation({ user: user.id, title });
  } else {
    conversation = await findConversationByIdAndUser(conversationId, user.id);

    if (!conversation) {
      return next(new AppError(404, "Conversation not found"));
    }
  }

  const messages = (await findMessagesByConversation(conversation.id))
    .map((msg) => {
      if (msg.role === "user") {
        return new HumanMessage(msg.content);
      } else if (msg.role === "assistant") {
        return new AIMessage(msg.content);
      }

      return null;
    })
    .filter(Boolean);

  messages.push(new HumanMessage(content));

  await createMessage({
    role: "user",
    content: content,
    conversation: conversation._id,
  });

  const agent = createAgent({
    model,
    tools,
  });

  const stream = await agent.stream(
    {
      messages: [
        new SystemMessage(`
          - Your name is DownBot.
          - Current President of USA is Trump.
        `),
        ...messages,
      ],
    },
    {
      streamMode: "messages",
    },
  );

  // --------------- set Headers for SSE -----------------
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Connection", "keep-alive");

  // -------------- send conversation details via SSE ----------------
  res.write(
    `data: ${JSON.stringify({
      conversationId: conversation.id,
      title: conversation.title,
    })}\n\n`,
  );

  let aiChunk = null;
  for await (const [chunk] of stream) {
    // Sirf AI ke text chunks stream karein, tool execution outputs ko skip karein
    if (chunk._getType() !== "ai") continue;

    if (aiChunk === null) {
      aiChunk = chunk;
    } else {
      aiChunk = aiChunk.concat(chunk);
    }

    if (chunk.content) {
      res.write(
        `data: ${JSON.stringify({
          chunk: chunk.content,
        })}\n\n`,
      );
    }
  }

  // -------- end of SSE --------
  res.end();

  if (aiChunk?.content) {
    await createMessage({
      role: "assistant",
      content: aiChunk.content,
      conversation: conversation._id,
    });
  }
}

export async function getAllConversations(req,res) {
    const user = req.user; 
    const conversations = await findConversationsByUser(user.id);
    return sendSuccess(res,200,'Conversations fetched successfully',{conversations});
}

export async function getMessagesByConversation(req,res,next) {
    const { conversationId } = req.params;
    const user = req.user ;  

    // ------ Check ownership of the conversation ---------
    const conversation = await  findConversationByIdAndUser(conversationId, user.id);

    if(!conversation) {
        return next(new AppError(404,'Conversation not found'));
    }

    const messages = await  findMessagesByConversation(conversation.id);

    return sendSuccess(res,200,"Messages fetched successfully", {messages});

}