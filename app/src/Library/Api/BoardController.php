<?php

declare(strict_types=1);

namespace App\Library\Api;

use App\Library\Auth\Auth;
use App\Library\Database\Board;
use App\Library\Database\BoardColumn;
use App\Library\Database\Card;
use App\Library\Database\Database;
use App\Library\Framework\Routing\ControllerAbstract;
use App\Library\Framework\Routing\ErrorResponse;
use App\Library\Framework\Routing\Response;
use App\Library\Framework\Routing\ResponseModel;
use App\Library\Framework\Routing\SuccessResponse;
use App\Library\Framework\Routing\ValidationErrorResponse;
use App\Library\Framework\Validation\MaxLength;
use App\Library\Framework\Validation\Required;
use Illuminate\Database\QueryException;

final class BoardController extends ControllerAbstract
{
  private const MAX_CARD_SORT_INDEX = 32767;

  public function boardsAction(): Response
  {
    $user = Auth::user();
    if ($user === null) {
      return (new ErrorResponse('User not found', 401))->toResponse();
    }

    $boards = Board::where('owner_user_id', $user->user_id)->orderBy('board_id')->get();

    return (new SuccessResponse(['boards' => $boards->toArray()]))->toResponse();
  }

  public function createBoardAction(): Response
  {
    $user = Auth::user();
    if ($user === null) {
      return (new ErrorResponse('User not found', 401))->toResponse();
    }

    $board = new Board(['owner_user_id' => $user->user_id]);

    return $this->saveBoard($board, $this->input())->toResponse();
  }

  public function editBoardAction(): Response
  {
    $input = $this->input();

    return $this->withBoard($input, fn (Board $board) => $this->saveBoard($board, $input));
  }

  public function deleteBoardAction(): Response
  {
    return $this->withBoard($this->input(), static function (Board $board): ResponseModel {
      Card::where('board_id', $board->board_id)->delete();
      $board->columns()->delete();
      $board->delete();

      return new SuccessResponse();
    });
  }

  public function boardColumnsAction(): Response
  {
    return $this->withBoard($_GET, fn (Board $board) => $this->boardColumns($board->board_id), write: false);
  }

  public function createBoardColumnAction(): Response
  {
    $input = $this->input();

    return $this->withBoard($input, function (Board $board) use ($input): ResponseModel {
      return $this->saveColumn(new BoardColumn(['board_id' => $board->board_id, 'color' => null]), $input);
    });
  }

  public function editBoardColumnAction(): Response
  {
    $input = $this->input();

    return $this->withColumn($input, fn (BoardColumn $column) => $this->saveColumn($column, $input));
  }

  public function deleteBoardColumnAction(): Response
  {
    return $this->withColumn($this->input(), static function (BoardColumn $column): ResponseModel {
      Card::where('board_id', $column->board_id)->where('column_id', $column->column_id)->delete();
      $column->delete();

      return new SuccessResponse();
    });
  }

  public function cardsAction(): Response
  {
    return $this->withBoard($_GET, fn (Board $board) => $this->boardCards($board->board_id), write: false);
  }

  public function createCardAction(): Response
  {
    $input = $this->input();

    return $this->withColumn($input, function (BoardColumn $column) use ($input): ResponseModel {
      return $this->saveCard(new Card(['board_id' => $column->board_id, 'column_id' => $column->column_id]), $input);
    });
  }

  public function editCardAction(): Response
  {
    $input = $this->input();

    return $this->withCard($input, fn (Card $card) => $this->saveCard($card, $input));
  }

  public function deleteCardAction(): Response
  {
    return $this->withCard($this->input(), static function (Card $card): ResponseModel {
      $card->delete();

      return new SuccessResponse();
    });
  }

  public function moveCardAction(): Response
  {
    $input = $this->input();

    return $this->withBoard($input, function (Board $board) use ($input): ResponseModel {
      $cardId = $this->integer($input['card_id'] ?? null);
      if ($cardId === null) {
        return $this->invalid('card_id', 'invalid_integer');
      }
      $columnId = $this->integer($input['target_column_id'] ?? null);
      if ($columnId === null) {
        return $this->invalid('target_column_id', 'invalid_integer');
      }
      $before = $input['before_card_id'] ?? null;
      $beforeId = $this->integer($before);
      if ($before !== null && $beforeId === null) {
        return $this->invalid('before_card_id', 'invalid_integer');
      }

      $card = Card::where('board_id', $board->board_id)->find($cardId);
      if ($card === null) {
        return new ErrorResponse('Card not found', 404);
      }
      if (!$board->columns()->whereKey($columnId)->exists()) {
        return new ErrorResponse('Board column not found', 404);
      }

      return $this->moveCard($card, $columnId, $beforeId);
    });
  }

  public function moveBoardColumnAction(int $direction): Response
  {
    return $this->withColumn($this->input(), function (BoardColumn $column) use ($direction): ResponseModel {
      $columns = BoardColumn::where('board_id', $column->board_id)
        ->orderBy('ordinal_position')->orderBy('column_id')->get();
      $position = $columns->search(
        static fn (BoardColumn $item): bool => $item->column_id === $column->column_id,
      );
      $neighbor = $columns->get($position + $direction);
      if ($neighbor !== null) {
        $originalPosition = $column->ordinal_position;
        $column->update(['ordinal_position' => $neighbor->ordinal_position]);
        $neighbor->update(['ordinal_position' => $originalPosition]);
      }

      return $this->boardColumns($column->board_id);
    });
  }

  public function newOrdinalPositionsAction(): Response
  {
    $input = $this->input();

    return $this->withBoard($input, function (Board $board) use ($input): ResponseModel {
      $positions = $input['ordinal_positions'] ?? null;
      $columns = $board->columns()->get()->keyBy('column_id');
      if (!is_array($positions) || count($positions) !== $columns->count()) {
        return $this->invalid('ordinal_positions');
      }

      $seen = [];
      foreach ($positions as $columnId => $value) {
        $position = $this->integer($value, -32768, 32767);
        if (!$columns->has($columnId) || $position === null || isset($seen[$position])) {
          return $this->invalid('ordinal_positions');
        }

        $seen[$position] = true;
        $positions[$columnId] = $position;
      }

      foreach ($positions as $columnId => $position) {
        $columns[$columnId]->update(['ordinal_position' => $position]);
      }

      return new SuccessResponse();
    });
  }

  private function withBoard(array $input, callable $action, bool $write = true): Response
  {
    $user = Auth::user();
    if ($user === null) {
      return (new ErrorResponse('User not found', 401))->toResponse();
    }

    $boardId = $this->integer($input['board_id'] ?? null);
    if ($boardId === null) {
      return $this->invalid('board_id', 'invalid_integer')->toResponse();
    }

    $query = Board::where('owner_user_id', $user->user_id)->whereKey($boardId);

    try {
      $response = Database::connection()->transaction(static function () use ($query, $action, $write): ResponseModel {
        $board = ($write ? $query->lockForUpdate() : $query->sharedLock())->first();

        return $board === null ? new ErrorResponse('Board not found', 404) : $action($board);
      });
    } catch (QueryException $e) {
      if ($e->getCode() !== '23503') { // foreign_key_violation
        throw $e;
      }

      $response = new ErrorResponse('Board or column is still referenced', 409);
    }

    return $response->toResponse();
  }

  private function withColumn(array $input, callable $action): Response
  {
    return $this->withBoard($input, function (Board $board) use ($input, $action): ResponseModel {
      $columnId = $this->integer($input['column_id'] ?? null);
      if ($columnId === null) {
        return $this->invalid('column_id', 'invalid_integer');
      }

      $column = $board->columns()->find($columnId);

      return $column === null ? new ErrorResponse('Board column not found', 404) : $action($column);
    });
  }

  private function withCard(array $input, callable $action): Response
  {
    return $this->withColumn($input, function (BoardColumn $column) use ($input, $action): ResponseModel {
      $cardId = $this->integer($input['card_id'] ?? null);
      if ($cardId === null) {
        return $this->invalid('card_id', 'invalid_integer');
      }

      $card = Card::where('board_id', $column->board_id)->where('column_id', $column->column_id)->find($cardId);

      return $card === null ? new ErrorResponse('Card not found', 404) : $action($card);
    });
  }

  private function saveBoard(Board $board, array $input): ResponseModel
  {
    $create = !$board->exists;
    $fields = array_intersect_key($input, ['title' => true]);
    if (($error = $this->titleError($fields, $create)) !== null) {
      return $this->invalid('title', $error);
    }

    $board->fill($fields)->save();

    return new SuccessResponse(['boards' => [$board->toArray()]], $create ? 201 : 200);
  }

  private function saveColumn(BoardColumn $column, array $input): ResponseModel
  {
    $create = !$column->exists;
    $fields = array_intersect_key($input, ['title' => true, 'color' => true, 'ordinal_position' => true]);
    if (($error = $this->titleError($fields, $create)) !== null) {
      return $this->invalid('title', $error);
    }
    if (isset($fields['color']) && ($error = $this->stringError($fields['color'], 6)) !== null) {
      return $this->invalid('color', $error);
    }
    if ($create || array_key_exists('ordinal_position', $fields)) {
      $position = $this->integer($fields['ordinal_position'] ?? null, -32768, 32767);
      if ($position === null) {
        return $this->invalid('ordinal_position', 'invalid_integer');
      }

      $columns = BoardColumn::where('board_id', $column->board_id)->where('ordinal_position', $position);
      if (!$create) {
        $columns->whereKeyNot($column->getKey());
      }
      if ($columns->exists()) {
        return $this->invalid('ordinal_position');
      }

      $fields['ordinal_position'] = $position;
    }

    $column->fill($fields)->save();

    return new SuccessResponse(['board_columns' => [$column->toArray()]], $create ? 201 : 200);
  }

  private function saveCard(Card $card, array $input): ResponseModel
  {
    if (($error = $this->titleError($input, true)) !== null) {
      return $this->invalid('title', $error);
    }

    if (array_key_exists('content', $input)) {
      $content = $input['content'];
      if ($content !== null && (!is_string($content) || str_contains($content, "\0"))) {
        return $this->invalid('content', 'invalid_string');
      }
      $card->content = $content;
    }

    $create = !$card->exists;
    if ($create) {
      $last = Card::where('board_id', $card->board_id)->where('column_id', $card->column_id)->max('sort_index');
      // Cards at the smallint limit are ordered by card_id.
      $card->sort_index = min(self::MAX_CARD_SORT_INDEX, ($last ?? -1) + 1);
    }

    $card->title = trim($input['title']);
    $card->save();

    return new SuccessResponse(['cards' => [$card->refresh()->toArray()]], $create ? 201 : 200);
  }

  private function moveCard(Card $card, int $columnId, ?int $beforeId): ResponseModel
  {
    $destination = Card::where('board_id', $card->board_id)
      ->where('column_id', $columnId)->whereKeyNot($card->getKey())
      ->orderBy('sort_index')->orderBy('card_id')->get();
    $position = $beforeId === null ? $destination->count() : $destination->search(
      static fn (Card $candidate): bool => $candidate->card_id === $beforeId,
    );
    if ($position === false) {
      return new ErrorResponse('Destination card not found', 404);
    }

    $cards = $destination->all();
    $first = min(0, self::MAX_CARD_SORT_INDEX - count($cards));
    if ($first < -32768) {
      return new ErrorResponse('Destination column is full', 409);
    }

    $card->column_id = $columnId;
    array_splice($cards, $position, 0, [$card]);
    foreach ($cards as $index => $item) {
      $item->sort_index = $first + $index;
      $item->save();
    }

    return $this->boardCards($card->board_id);
  }

  private function boardColumns(int $boardId): SuccessResponse
  {
    $columns = BoardColumn::where('board_id', $boardId)->orderBy('ordinal_position')->orderBy('column_id')->get();

    return new SuccessResponse(['board_columns' => $columns->toArray()]);
  }

  private function boardCards(int $boardId): SuccessResponse
  {
    $cards = Card::where('board_id', $boardId)->orderBy('sort_index')->orderBy('card_id')->get();

    return new SuccessResponse(['cards' => $cards->toArray()]);
  }

  private function titleError(array $fields, bool $required): ?string
  {
    if (!$required && !array_key_exists('title', $fields)) {
      return null;
    }

    $title = $fields['title'] ?? null;

    return (new Required())->validate($title) ?? $this->stringError($title, 255);
  }

  private function stringError(mixed $value, int $max): ?string
  {
    return (new MaxLength($max))->validate($value) ?? (str_contains($value, "\0") ? 'invalid_string' : null);
  }

  private function integer(mixed $value, int $min = 1, int $max = PHP_INT_MAX): ?int
  {
    if (!is_int($value) && !is_string($value)) {
      return null;
    }

    $number = filter_var($value, FILTER_VALIDATE_INT, ['options' => ['min_range' => $min, 'max_range' => $max]]);

    return $number === false ? null : $number;
  }

  private function invalid(string $field, string $error = 'invalid_value'): ValidationErrorResponse
  {
    return new ValidationErrorResponse([$field => [$error]]);
  }
}
