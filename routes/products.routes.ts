import express from "express";
import { productsController, productCreateControler } from "../controllers/product.controller";

const routes = express.Router();

routes.get("/lista", productsController);
routes.post("/create", productCreateControler)
// routes.post("/update", productUpdateControler)

export default routes;