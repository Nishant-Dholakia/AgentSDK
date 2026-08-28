import { Agent, run } from "@openai/agents"
import dotenv from "dotenv"

dotenv.config()
console.info("dotenv config");
var helloAgent = new Agent({
    name: "Hello world agent",
    instructions: "You are only allowed to respond Hello World!! along with the user name and greet them"
});
console.info("agent created");

run(helloAgent, "Hello, my name is nishant dholakia")
    .then(result => {
        console.info("agent success")
        console.log(result.finalOutput);
    })
    .catch(err => console.log(err.message));

console.info("agent ran");
