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
        // TODO : implement game api call
        const url = GAME_URL;
        const response = await axios.get(
            url,
            {
                params: {
                    query: game.toLowerCase(),
                },
                headers: {
                    "x-api-key": GAME_API_KEY,
                },
            }
        );
        // console.log("response ", response.data);
        return `the details of game ${game} are ${response.data}`;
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

main("Tell me about minecraft, gta5, valorant");