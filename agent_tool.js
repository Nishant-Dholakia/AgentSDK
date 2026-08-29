import { Agent, run, tool } from "@openai/agents";
import { z } from "zod";
import axios from "axios";
import { Resend } from "resend";
import dotenv from "dotenv";

dotenv.config()

const resend = new Resend(process.env.RESEND_API_KEY);

const GameAgentResponse = z.object({
    game: z.string().describe("name of the game"),
    genre: z.string().describe("genre of the game"),
    release: z.string().describe("release year of game"),
    avg_rating: z.number().describe("game average rating"),
    total_ratings: z.number().describe("total number of ratings"),
    description: z.string().optional().describe("description of game")
})

const getGameTool = tool({
    name: "get_game_details",
    description: "return information about games",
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

    description: "Send an email to the specified email address.",

    parameters: z.object({
        toEmail: z.string().describe("Email address of receiver"),
        subject: z.string().describe("Subject of the email"),
        body: z.string().describe("Content of the email"),
    }),

    execute: async ({ body, subject, toEmail }) => {
        console.log(`📧 Sending email to: ${toEmail}`);

        try {
            const { data, error } = await resend.emails.send({
                from: "Game Agent <onboarding@resend.dev>",
                to: [toEmail],
                subject: subject,
                html: `<p>${body}</p>`,
            });

            if (error) {
                console.error("❌ Resend error:", error);
                throw new Error(`Failed to send email: ${error.message}`);
            }

            console.log("✅ Email sent:", data);

            return `Email successfully sent to ${toEmail}`;
        } catch (error) {
            console.error("❌ Email error:", error);
            throw error;
        }
    },
});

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
- Email body must be a proper html page .
- In case of multiple game details, batch all results and send single email.
`,
    tools: [getGameTool, sendEmailTool],
    outputType: GameAgentResponse,
});

async function main(query = '') {
    const result = await run(gameAgent, query);
    console.log("result \n", result.finalOutput);
}

main("Tell me about minecraft, valorant and elden ring and send that data to my mail nishantdholakia2020@gmail.com");