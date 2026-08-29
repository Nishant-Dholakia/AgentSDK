import { Agent, run, tool } from "@openai/agents";
import { z } from "zod";
import dotenv from "dotenv"

dotenv.config()


const getGameTool = tool({
    name: "get_game_details",
    description: "return information about games ( name, developed by, rating, pricing, estimated play time )",
    parameters: z.object({
        game: z.string().describe("name of the game")
    }),
    execute: async function ({ game }) {
        // TODO : implement game api call
        return "Game is developed by rockstar games with rating of 4.5 of 32hours and 3500 inr."
    }
})

const gameAgent = new Agent({
    name: "Game agent",
    instructions: "You are an agent who gives information about games retrieved from the tool in a gamer's accent analyzing the type of game requested.",
    tools: [getGameTool]
});

async function main(query = '') {
    const result = await run(gameAgent, query);
    console.log(result.finalOutput);
}

main("Tell me about gta 6");