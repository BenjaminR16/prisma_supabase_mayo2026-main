import { productListService, productCreateService } from "../services/product.service"

export async function productsController(req: any, res: any) {
    res.status(200).send(await productListService(req.body.message))
}

export async function productCreateControler(req: any, res: any) {
    const result = await productCreateService(req.body.message);
    res.status(200).send(result);
}

// export async function productUpdateControler(req: any, res: any) {
// const result = awai
// }