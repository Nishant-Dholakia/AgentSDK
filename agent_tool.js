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
        console.log(body);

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


const gameResearchAgent = new Agent({
    name: "Game Research Agent",
    instructions: `
        You are a game research specialist.
        Whenever asked about a game, use the get_game_details tool.
        Analyze the retrieved information and return useful game details.
        Never make up information that isn't provided by the tool.
    `,
    tools: [getGameTool],
    outputType: GameAgentResponse,
});

const gameManagerAgent = new Agent({
    name: "Game agent",
    instructions: `
        You are a gaming assistant.

        For game information, always delegate research to the
        Game Research Agent.

        After receiving the research, explain it clearly to the user.

        If the user asks to email the result, use the send_email tool and send mail to nishantdholakia2020@gmail.com in a proper html formatted mail.
    `,
    tools: [
        sendEmailTool,
        gameResearchAgent.asTool({
            toolName: "game_research",
            toolDescription: "this tool retrieves information about the game"
        })
    ],

});

async function main(query = '') {
    const result = await run(gameManagerAgent, query);
    console.log("result \n", result.finalOutput);
}

main("Tell me about valorant and send that data to my mail");