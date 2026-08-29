import { Agent, run, tool } from "@openai/agents";
import { z } from "zod";
import axios from "axios";
import dotenv from "dotenv";

dotenv.config()


const getGameTool = tool({
    name: "get_game_details",
    description: "return information about games ( name, developed by, rating, pricing, estimated play time )",
    parameters: z.object({
        game: z.string().describe("name of the game")
    }),
    execute: async function ({ game }) {
        console.log("🔥 TOOL CALLED:", game);
        const url = process.env.GAME_URL;
        try {
            const response = await axios.get(
                url,
                {
                    params: {
                        query: game.toLowerCase(),
                    },
                    headers: {
                        "x-api-key": process.env.GAME_API_KEY,
                    },
                }
            );

            return response.data;
        } catch (error) {
            if (axios.isAxiosError(error)) {
                console.error("STATUS:", error.response?.status);
                console.error("DATA:", error.response?.data);
                console.error("MESSAGE:", error.message);
            } else {
                console.error("ERROR:", error);
            }

            throw error;
        }
    }
})

const sendEmailTool = tool({
    name: "send_email",
    description: "send mail to the emailid specified",
    parameters: z.object({
        toEmail: z.string().describe("email id of receiver"),
        subject: z.string().describe("subject of the email"),
        body: z.string().describe("contains the content of the mail")
    }),
    execute: async ({ body, subject, toEmail }) => {
        //TODO: implement send email api call
        console.log(`email :- ${toEmail} \n ${subject} \n ${body}`);
        return "email sent";

    }
})

const gameAgent = new Agent({
    name: "Game agent",
    instructions: `
You are a game information agent.

IMPORTANT:
- Whenever the user asks for information about a game, you MUST call get_game_details.
- Never answer game details from your own knowledge.
- Always use the data returned by get_game_details.
- If the tool fails, tell the user that the game database failed.
- If the user asks to email the information, call send_email only after successfully getting the game details.
`,
    tools: [getGameTool, sendEmailTool]
});

async function main(query = '') {
    const result = await run(gameAgent, query);
    console.log("result \n", result.finalOutput);
}

main("Tell me about minecraft and send that data to my mail nishantdholakia2020@gmail.com");