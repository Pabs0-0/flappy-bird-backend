const express = require("express");
const cors = require("cors");
require("dotenv").config();

const { pool, createTables } = require("./db");

const app = express();
const PORT = process.env.PORT || 3001;

app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "API de Flappy Bird funcionando",
    endpoints: ["GET /health", "GET /scores?world=day", "POST /scores"],
  });
});

app.get("/health", async (req, res) => {
  try {
    await pool.query("SELECT NOW()");
    res.json({
      status: "ok",
      database: "connected",
    });
  } catch (error) {
    res.status(500).json({
      status: "error",
      database: "disconnected",
      message: error.message,
    });
  }
});

app.get("/scores", async (req, res) => {
  const { world } = req.query;

  const allowedWorlds = ["day", "afternoon", "night"];

  if (!world || !allowedWorlds.includes(world)) {
    return res.status(400).json({
      error: "Debes enviar un mundo válido: day, afternoon o night",
    });
  }

  try {
    const result = await pool.query(
      `
      SELECT id, player_name, score, world, created_at
      FROM scores
      WHERE world = $1
      ORDER BY score DESC, created_at ASC
      LIMIT 5;
      `,
      [world]
    );

    res.json(result.rows);
  } catch (error) {
    console.error("Error obteniendo puntajes:", error);

    res.status(500).json({
      error: "Error al obtener los puntajes",
    });
  }
});

app.post("/scores", async (req, res) => {
  const { name, score, world } = req.body;

  const allowedWorlds = ["day", "afternoon", "night"];

  if (!name || typeof name !== "string") {
    return res.status(400).json({
      error: "El nombre del jugador es obligatorio",
    });
  }

  if (typeof score !== "number" || score < 0) {
    return res.status(400).json({
      error: "El puntaje debe ser un número mayor o igual a 0",
    });
  }

  if (!world || !allowedWorlds.includes(world)) {
    return res.status(400).json({
      error: "El mundo debe ser day, afternoon o night",
    });
  }

  try {
    const cleanName = name.trim().slice(0, 80);

    const result = await pool.query(
      `
      INSERT INTO scores (player_name, score, world)
      VALUES ($1, $2, $3)
      RETURNING id, player_name, score, world, created_at;
      `,
      [cleanName, score, world]
    );

    res.status(201).json(result.rows[0]);
  } catch (error) {
    console.error("Error guardando puntaje:", error);

    res.status(500).json({
      error: "Error al guardar el puntaje",
    });
  }
});

const startServer = async () => {
  try {
    await createTables();

    app.listen(PORT, () => {
      console.log(`Backend corriendo en http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error("No se pudo iniciar el backend:", error.message);
    process.exit(1);
  }
};

startServer();