import "dotenv/config";
import { spawn } from "child_process";
import readline from "readline";
import { Ollama } from "ollama";

const ai = new Ollama({
    host: "https://ollama.com",
    headers: { Authorization: "Bearer " + process.env.OLLAMA_API_KEY },
});

function spawnServer() {
    const npxCommand = process.platform === "win32" ? "npx.cmd" : "npx";
    return spawn(npxCommand, ["tsx", "./mcp/mcp_server.ts"], {
        shell: true,
        stdio: ["pipe", "pipe", "inherit"],
    });
}

async function reqAI(msg: string) {
    const response = await ai.chat({
        model: "gpt-oss:120b",
        messages: [
            {
                role: "user",
                //mejora prompt y anadimos que el mensaje de texto plano lo convierta en json
                content: `
Convierte el mensaje en JSON.

RESPONDE SOLO JSON.

Acciones:

1. listar:
{"action":"listProducts"}

2. crear:
{
    "action":"createProduct",
    "data":{
    "title":"string",
    "precio":0,
    "descripcion":"string"
    }
}

3. Actualizar producto:
{
    "action":"updateProduct",
    "data":{
        "id":"string (solo si el usuario lo menciona)",
        "title":"string (opcional)",
        "precio":0 (opcional),
        "descripcion":"string (opcional)"
    }
}

IMPORTANTE:
- Si el usuario NO da el id, intenta identificar el producto por el título.
- Solo incluye los campos que el usuario mencione.
- No inventes datos.

4. Eliminar producto:
{
    "action":"deleteProduct",
    "data":{
        "id":"string (si existe)",
        "title":"string (si no hay id)"
    }
}

Ejemplos:

Usuario: "crea un teclado de 40 euros"
{"action":"createProduct","data":{"title":"teclado","precio":40,"descripcion":""}}

Usuario: "actualiza el teclado y ponlo a 50 euros"
{"action":"updateProduct","data":{"title":"teclado","precio":50}}

Usuario: "borra el teclado"
{"action":"deleteProduct","data":{"title":"teclado"}}
Mensaje:
${msg}
        ` ,
            },
        ],
        stream: false,
    });

    //esto hace que me devuelva el action
    return JSON.parse(response.message.content);
}

//ESTA FUNCION LA IMPORTAMOS EN EL SERVICIO Y ES LA QUE ORQUESTA LAS INTERACCIONES
export async function mcpProductClient(msg: string): Promise<any> {
    const child = spawnServer();
    let messageId = 0

    const serverReader = readline.createInterface({
        input: child.stdout as any,
        terminal: false,
    });

    const aiResult = await reqAI(msg);
    messageId++
    const request = {
        id: messageId,
        method: "tools/call",
        params: aiResult, //pasamos el action que debera elegir en el sw
    };

    //enviamos las cosas al servidor mcp
    child.stdin.write(JSON.stringify(request) + "\n");

    return new Promise((resolve, reject) => {
        //procesamos la respuesta del servidor
        serverReader.on("line", (line) => {
            try {
                const res = JSON.parse(line);

                if (res.result !== undefined) {
                    console.log("💬 Mensaje del servidor:", res.result);
                    resolve(res.result);
                }
            } catch (err) {
                console.error("❌ Error parseando JSON:", err);
                reject("algo salio mal");
            }
        });
    });
}