import { Router } from "express";
import { getCalendar } from "../controllers/calendarController";
import { requireAuth } from "../middlewares/auth";

const router = Router();

// Qualquer usuário autenticado pode consultar o calendário. O que cada
// perfil enxerga é decidido dentro do controller.
router.get("/", requireAuth, getCalendar);

export default router;
