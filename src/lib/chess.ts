import { Chess, Square, Move } from "chess.js";

export type GameStatus =
  | "playing"
  | "check"
  | "checkmate"
  | "stalemate"
  | "draw";

export interface GameState {
  fen: string;
  turn: "w" | "b";
  status: GameStatus;
  winner: "w" | "b" | null;
  isCheck: boolean;
  moveHistory: string[];
  lastMove: { from: string; to: string } | null;
}

export function createGame(): GameState {
  const chess = new Chess();
  return toGameState(chess);
}

export function applyMove(fen: string, from: string, to: string, promotion?: string): GameState | { error: string } {
  const chess = new Chess(fen);

  try {
    const move = chess.move({ from: from as Square, to: to as Square, promotion: promotion as "q" | "r" | "b" | "n" | undefined });
    if (!move) {
      return { error: "Invalid move" };
    }
    return toGameState(chess, move);
  } catch {
    return { error: "Invalid move" };
  }
}

export function getLegalMoves(fen: string, square: string): string[] {
  const chess = new Chess(fen);
  const moves = chess.moves({ square: square as Square, verbose: true }) as Move[];
  return moves.map((m) => m.to);
}

function toGameState(chess: Chess, lastMove?: Move): GameState {
  let status: GameStatus = "playing";
  let winner: "w" | "b" | null = null;

  if (chess.isCheckmate()) {
    status = "checkmate";
    winner = chess.turn() === "w" ? "b" : "w";
  } else if (chess.isStalemate()) {
    status = "stalemate";
  } else if (chess.isDraw()) {
    status = "draw";
  } else if (chess.isCheck()) {
    status = "check";
  }

  return {
    fen: chess.fen(),
    turn: chess.turn(),
    status,
    winner,
    isCheck: chess.isCheck(),
    moveHistory: chess.history(),
    lastMove: lastMove ? { from: lastMove.from, to: lastMove.to } : null,
  };
}

export const PIECE_UNICODE: Record<string, string> = {
  wK: "♔", wQ: "♕", wR: "♖", wB: "♗", wN: "♘", wP: "♙",
  bK: "♚", bQ: "♛", bR: "♜", bB: "♝", bN: "♞", bP: "♟",
};

export function getPieceAt(fen: string, square: string): string | null {
  const chess = new Chess(fen);
  const piece = chess.get(square as Square);
  if (!piece) return null;
  const key = piece.color + piece.type.toUpperCase();
  return PIECE_UNICODE[key] ?? null;
}

export function parseBoard(fen: string): (string | null)[][] {
  const chess = new Chess(fen);
  const board: (string | null)[][] = [];
  const ranks = ["8", "7", "6", "5", "4", "3", "2", "1"];
  const files = ["a", "b", "c", "d", "e", "f", "g", "h"];

  for (const rank of ranks) {
    const row: (string | null)[] = [];
    for (const file of files) {
      const square = (file + rank) as Square;
      const piece = chess.get(square);
      if (piece) {
        const key = piece.color + piece.type.toUpperCase();
        row.push(PIECE_UNICODE[key] ?? null);
      } else {
        row.push(null);
      }
    }
    board.push(row);
  }
  return board;
}

export function squareToCoords(square: string): { row: number; col: number } {
  const file = square.charCodeAt(0) - "a".charCodeAt(0);
  const rank = 8 - parseInt(square[1], 10);
  return { row: rank, col: file };
}

export function coordsToSquare(row: number, col: number): string {
  const file = String.fromCharCode("a".charCodeAt(0) + col);
  const rank = 8 - row;
  return file + rank;
}
