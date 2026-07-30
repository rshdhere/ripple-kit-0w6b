import { NextResponse } from "next/server";
import { createGame, applyMove, getLegalMoves } from "@/lib/chess";

export async function GET(request: Request) {
  const { searchParams } = new URL(request.url);
  const action = searchParams.get("action");

  if (action === "new") {
    const game = createGame();
    return NextResponse.json(game);
  }

  const fen = searchParams.get("fen");
  const square = searchParams.get("square");

  if (fen && square) {
    const moves = getLegalMoves(fen, square);
    return NextResponse.json({ moves });
  }

  const game = createGame();
  return NextResponse.json(game);
}

export async function POST(request: Request) {
  const body = await request.json();
  const { action, fen, from, to, promotion } = body;

  if (action === "new") {
    return NextResponse.json(createGame());
  }

  if (action === "move" && fen && from && to) {
    const result = applyMove(fen, from, to, promotion);
    if ("error" in result) {
      return NextResponse.json(result, { status: 400 });
    }
    return NextResponse.json(result);
  }

  return NextResponse.json({ error: "Invalid request" }, { status: 400 });
}
