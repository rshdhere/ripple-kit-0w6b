"use client";

import { useCallback, useEffect, useState } from "react";
import { cn } from "@/lib/utils";
import { coordsToSquare, parseBoard, type GameState } from "@/lib/chess";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { RotateCcw, Crown, AlertCircle } from "lucide-react";

const FILES = ["a", "b", "c", "d", "e", "f", "g", "h"];
const RANKS = ["8", "7", "6", "5", "4", "3", "2", "1"];

export function ChessApp() {
  const [game, setGame] = useState<GameState | null>(null);
  const [selected, setSelected] = useState<string | null>(null);
  const [legalMoves, setLegalMoves] = useState<string[]>([]);
  const [promotionPending, setPromotionPending] = useState<{
    from: string;
    to: string;
  } | null>(null);
  const [loading, setLoading] = useState(true);

  const fetchNewGame = useCallback(async () => {
    setLoading(true);
    setSelected(null);
    setLegalMoves([]);
    setPromotionPending(null);
    const res = await fetch("/api/game?action=new");
    const data = await res.json();
    setGame(data);
    setLoading(false);
  }, []);

  useEffect(() => {
    fetchNewGame();
  }, [fetchNewGame]);

  const fetchLegalMoves = async (fen: string, square: string) => {
    const res = await fetch(
      `/api/game?fen=${encodeURIComponent(fen)}&square=${square}`
    );
    const data = await res.json();
    setLegalMoves(data.moves ?? []);
  };

  const makeMove = async (from: string, to: string, promotion?: string) => {
    if (!game) return;

    const res = await fetch("/api/game", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        action: "move",
        fen: game.fen,
        from,
        to,
        promotion,
      }),
    });

    if (res.ok) {
      const data = await res.json();
      setGame(data);
      setSelected(null);
      setLegalMoves([]);
      setPromotionPending(null);
    }
  };

  const handleSquareClick = async (row: number, col: number) => {
    if (!game || game.status === "checkmate" || game.status === "stalemate" || game.status === "draw") {
      return;
    }

    const square = coordsToSquare(row, col);

    if (promotionPending) return;

    if (selected && legalMoves.includes(square)) {
      const board = parseBoard(game.fen);
      const piece = board[row][col];
      const isPromotion =
        (game.turn === "w" && row === 0) || (game.turn === "b" && row === 7);

      if (isPromotion && !piece) {
        setPromotionPending({ from: selected, to: square });
        return;
      }

      await makeMove(selected, square);
      return;
    }

    const board = parseBoard(game.fen);
    const piece = board[row][col];
    if (!piece) {
      setSelected(null);
      setLegalMoves([]);
      return;
    }

    const isWhitePiece = "♔♕♖♗♘♙".includes(piece);
    const isBlackPiece = "♚♛♜♝♞♟".includes(piece);

    if (
      (game.turn === "w" && !isWhitePiece) ||
      (game.turn === "b" && !isBlackPiece)
    ) {
      return;
    }

    if (selected === square) {
      setSelected(null);
      setLegalMoves([]);
    } else {
      setSelected(square);
      await fetchLegalMoves(game.fen, square);
    }
  };

  const handlePromotion = (piece: string) => {
    if (promotionPending) {
      makeMove(promotionPending.from, promotionPending.to, piece);
    }
  };

  const statusMessage = () => {
    if (!game) return "";
    switch (game.status) {
      case "checkmate":
        return game.winner === "w" ? "Checkmate — White wins!" : "Checkmate — Black wins!";
      case "stalemate":
        return "Stalemate — Draw";
      case "draw":
        return "Draw";
      case "check":
        return game.turn === "w" ? "White is in check" : "Black is in check";
      default:
        return game.turn === "w" ? "White to move" : "Black to move";
    }
  };

  if (loading || !game) {
    return (
      <div className="min-h-screen flex items-center justify-center">
        <div className="animate-pulse text-muted-foreground">Loading board…</div>
      </div>
    );
  }

  const board = parseBoard(game.fen);
  const lastFrom = game.lastMove?.from ?? null;
  const lastTo = game.lastMove?.to ?? null;

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b bg-card/50 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <Crown className="h-7 w-7 text-primary" aria-hidden="true" />
            <h1 className="text-xl font-bold tracking-tight">Chess</h1>
          </div>
          <Button variant="outline" size="sm" onClick={fetchNewGame}>
            <RotateCcw className="h-4 w-4" />
            New Game
          </Button>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <div className="flex flex-col lg:flex-row gap-8 items-start justify-center">
          <div className="flex flex-col items-center gap-4 w-full lg:w-auto">
            <div
              className={cn(
                "flex items-center gap-2 px-4 py-2 rounded-full text-sm font-medium transition-colors",
                game.status === "check" || game.status === "checkmate"
                  ? "bg-destructive/10 text-destructive"
                  : "bg-secondary text-secondary-foreground"
              )}
            >
              {(game.status === "check" || game.status === "checkmate") && (
                <AlertCircle className="h-4 w-4" aria-hidden="true" />
              )}
              <span>{statusMessage()}</span>
            </div>

            <div
              className="relative rounded-lg overflow-hidden shadow-2xl border-2 border-border"
              role="grid"
              aria-label="Chess board"
            >
              {RANKS.map((rank, row) => (
                <div key={rank} className="flex" role="row">
                  <div
                    className="w-6 sm:w-8 flex items-center justify-center text-xs font-medium text-muted-foreground bg-card"
                    aria-hidden="true"
                  >
                    {rank}
                  </div>
                  {FILES.map((file, col) => {
                    const square = file + rank;
                    const isLight = (row + col) % 2 === 0;
                    const isSelected = selected === square;
                    const isLegalMove = legalMoves.includes(square);
                    const isLastFrom = lastFrom === square;
                    const isLastTo = lastTo === square;
                    const piece = board[row][col];

                    return (
                      <button
                        key={square}
                        type="button"
                        role="gridcell"
                        aria-label={
                          piece
                            ? `${square}, ${piece}`
                            : `${square}, empty`
                        }
                        className={cn(
                          "relative w-10 h-10 sm:w-14 sm:h-14 md:w-16 md:h-16 flex items-center justify-center text-2xl sm:text-3xl md:text-4xl select-none transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring focus-visible:ring-inset",
                          isLight ? "bg-board-light" : "bg-board-dark",
                          isSelected && "ring-2 ring-inset ring-board-highlight",
                          (isLastFrom || isLastTo) && "bg-board-highlight/40",
                          isLegalMove &&
                            "after:absolute after:inset-0 after:flex after:items-center after:justify-center",
                          isLegalMove &&
                            !piece &&
                            "after:content-[''] after:w-3 after:h-3 after:rounded-full after:bg-board-move/60",
                          isLegalMove &&
                            piece &&
                            "after:content-[''] after:inset-1 after:rounded-full after:ring-2 after:ring-board-move/70 after:bg-transparent",
                          "hover:brightness-105"
                        )}
                        onClick={() => handleSquareClick(row, col)}
                      >
                        <span className="drop-shadow-sm">{piece}</span>
                      </button>
                    );
                  })}
                </div>
              ))}
              <div className="flex" aria-hidden="true">
                <div className="w-6 sm:w-8" />
                {FILES.map((file) => (
                  <div
                    key={file}
                    className="w-10 sm:w-14 md:w-16 flex items-center justify-center text-xs font-medium text-muted-foreground bg-card py-1"
                  >
                    {file}
                  </div>
                ))}
              </div>
            </div>

            {promotionPending && (
              <div
                className="flex gap-2 p-3 bg-card border rounded-lg shadow-lg"
                role="dialog"
                aria-label="Choose promotion piece"
              >
                <span className="text-sm text-muted-foreground self-center mr-2">
                  Promote to:
                </span>
                {(game.turn === "w"
                  ? ["♕", "♖", "♗", "♘"]
                  : ["♛", "♜", "♝", "♞"]
                ).map((symbol, i) => {
                  const pieces = ["q", "r", "b", "n"];
                  return (
                    <Button
                      key={pieces[i]}
                      variant="outline"
                      size="icon"
                      className="text-2xl"
                      onClick={() => handlePromotion(pieces[i])}
                    >
                      {symbol}
                    </Button>
                  );
                })}
              </div>
            )}
          </div>

          <Card className="w-full lg:w-80 shrink-0">
            <CardHeader className="pb-3">
              <CardTitle className="text-lg">Move History</CardTitle>
            </CardHeader>
            <CardContent>
              {game.moveHistory.length === 0 ? (
                <p className="text-sm text-muted-foreground">No moves yet</p>
              ) : (
                <ol className="grid grid-cols-[auto_1fr_1fr] gap-x-3 gap-y-1 text-sm font-mono max-h-96 overflow-y-auto">
                  {Array.from(
                    { length: Math.ceil(game.moveHistory.length / 2) },
                    (_, i) => {
                      const whiteMove = game.moveHistory[i * 2];
                      const blackMove = game.moveHistory[i * 2 + 1];
                      return (
                        <li key={i} className="contents">
                          <span className="text-muted-foreground">{i + 1}.</span>
                          <span>{whiteMove}</span>
                          <span>{blackMove ?? ""}</span>
                        </li>
                      );
                    }
                  )}
                </ol>
              )}
            </CardContent>
          </Card>
        </div>
      </main>
    </div>
  );
}
