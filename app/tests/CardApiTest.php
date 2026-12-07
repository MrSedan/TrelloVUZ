<?php

declare(strict_types=1);

use PHPUnit\Framework\TestCase;

final class CardApiTest extends TestCase
{
  public function testCardsCanBeCreatedListedRenamedAndDeleted(): void
  {
    $owner = $this->register();
    $column = $this->createColumn($owner);
    $first = $this->request('/create-card', 201, $column + ['title' => 'First card'], $owner)['cards'][0];
    $second = $this->request('/create-card', 201, $column + ['title' => 'Second card'], $owner)['cards'][0];
    $list = '/cards?board_id=' . $column['board_id'];

    self::assertSame($column['column_id'], $first['column_id']);
    self::assertSame(
      ['First card', 'Second card'],
      array_column($this->request($list, 200, cookie: $owner)['cards'], 'title'),
    );

    $target = $column + ['card_id' => $first['card_id']];
    $this->request('/edit-card', 200, $target + ['title' => 'Renamed card'], $owner);
    self::assertSame('Renamed card', $this->request($list, 200, cookie: $owner)['cards'][0]['title']);

    $this->request('/delete-card', 200, $target, $owner);
    self::assertSame(
      [$second['card_id']],
      array_column($this->request($list, 200, cookie: $owner)['cards'], 'card_id'),
    );
  }

  public function testCardsRequireAuthenticationAndAValidTitle(): void
  {
    $owner = $this->register();
    $column = $this->createColumn($owner);
    $this->request('/create-card', 401, $column + ['title' => 'New card']);

    foreach ([' ', str_repeat('a', 256)] as $title) {
      $error = $this->request('/create-card', 422, $column + ['title' => $title], $owner);
      self::assertArrayHasKey('title', $error['errors']);
    }
  }

  public function testCardDescriptionCanBeSavedAndEdited(): void
  {
    $owner = $this->register();
    $column = $this->createColumn($owner);
    $description = "Первая строка\nВторая строка";
    $card = $this->request('/create-card', 201, $column + [
      'title' => 'Card with description',
      'content' => $description,
    ], $owner)['cards'][0];
    self::assertSame($description, $card['content']);

    $target = $column + ['card_id' => $card['card_id'], 'title' => $card['title']];
    $this->request('/edit-card', 200, $target + ['content' => 'New description'], $owner);
    $error = $this->request('/edit-card', 422, $target + ['content' => ['invalid']], $owner);
    self::assertArrayHasKey('content', $error['errors']);

    $cards = $this->request('/cards?board_id=' . $column['board_id'], 200, cookie: $owner)['cards'];
    self::assertSame('New description', $cards[0]['content']);
  }

  public function testMovesKeepCardOrderWithinAndBetweenColumns(): void
  {
    $owner = $this->register();
    $source = $this->createColumn($owner);
    $destination = $this->addColumn($owner, $source['board_id'], 1);
    $first = $this->request('/create-card', 201, $source + ['title' => 'First'], $owner)['cards'][0];
    $second = $this->request('/create-card', 201, $source + ['title' => 'Second'], $owner)['cards'][0];
    $third = $this->request('/create-card', 201, $destination + ['title' => 'Third'], $owner)['cards'][0];
    $list = '/cards?board_id=' . $source['board_id'];
    $move = ['board_id' => $source['board_id'], 'card_id' => $second['card_id']];

    $this->request('/move-card', 200, $move + [
      'target_column_id' => $source['column_id'],
      'before_card_id' => $first['card_id'],
    ], $owner);
    $cards = $this->request($list, 200, cookie: $owner)['cards'];
    self::assertSame(['Second', 'First'], $this->columnTitles($cards, $source['column_id']));

    $this->request('/move-card', 200, $move + [
      'target_column_id' => $destination['column_id'],
      'before_card_id' => $third['card_id'],
    ], $owner);
    $cards = $this->request($list, 200, cookie: $owner)['cards'];
    self::assertSame(['First'], $this->columnTitles($cards, $source['column_id']));
    self::assertSame(['Second', 'Third'], $this->columnTitles($cards, $destination['column_id']));

    $moved = $this->request('/move-card', 200, $move + ['target_column_id' => $destination['column_id']], $owner);
    self::assertSame(['First'], $this->columnTitles($moved['cards'], $source['column_id']));
    self::assertSame(['Third', 'Second'], $this->columnTitles($moved['cards'], $destination['column_id']));
  }

  public function testMovesRejectForeignColumnsAndCardsOutsideTheDestination(): void
  {
    $owner = $this->register();
    $other = $this->register();
    $source = $this->createColumn($owner);
    $destination = $this->addColumn($owner, $source['board_id'], 1);
    $foreign = $this->createColumn($other);
    $card = $this->request('/create-card', 201, $source + ['title' => 'Stay here'], $owner)['cards'][0];
    $anchor = $this->request('/create-card', 201, $source + ['title' => 'Other card'], $owner)['cards'][0];
    $move = ['board_id' => $source['board_id'], 'card_id' => $card['card_id']];

    $this->request('/move-card', 404, $move + ['target_column_id' => $destination['column_id']], $other);
    $this->request('/move-card', 404, $move + ['target_column_id' => $foreign['column_id']], $owner);
    $this->request('/move-card', 404, $move + [
      'target_column_id' => $destination['column_id'],
      'before_card_id' => $anchor['card_id'],
    ], $owner);

    $cards = $this->request('/cards?board_id=' . $source['board_id'], 200, cookie: $owner)['cards'];
    self::assertSame([$source['column_id'], $source['column_id']], array_column($cards, 'column_id'));
  }

  public function testLectureRoutesOrderCardsAndSwapAdjacentColumns(): void
  {
    $owner = $this->register();
    $left = $this->createColumn($owner);
    $right = $this->addColumn($owner, $left['board_id'], 10);
    $card = $this->request('/create-card', 201, $left + ['title' => 'Move me'], $owner)['cards'][0];

    $moved = $this->request('/frontend/move-board-column-right', 200, $left, $owner)['board_columns'];
    $stale = $this->request('/frontend/move-board-column-right', 200, $left, $owner)['board_columns'];
    self::assertSame($moved, $stale);
    $list = '/board-columns?board_id=' . $left['board_id'];
    $columns = $this->request($list, 200, cookie: $owner)['board_columns'];
    self::assertSame($moved, $columns);
    self::assertSame([$right['column_id'], $left['column_id']], array_column($columns, 'column_id'));
    self::assertSame([0, 10], array_column($columns, 'ordinal_position'));

    $this->request('/frontend/move-board-column-left', 200, $left, $owner);
    $columns = $this->request($list, 200, cookie: $owner)['board_columns'];
    self::assertSame([$left['column_id'], $right['column_id']], array_column($columns, 'column_id'));

    $cards = $this->request('/order-column-cards', 200, [
      'board_id' => $left['board_id'],
      'card_id' => $card['card_id'],
      'target_column_id' => $right['column_id'],
    ], $owner)['cards'];
    self::assertSame($right['column_id'], $cards[0]['column_id']);
  }

  public function testCardsAreScopedToTheBoardOwnerAndColumn(): void
  {
    $owner = $this->register();
    $other = $this->register();
    $column = $this->createColumn($owner);
    $otherColumn = $this->createColumn($other);
    $sibling = $this->request('/create-board-column', 201, [
      'board_id' => $column['board_id'],
      'ordinal_position' => 1,
      'title' => 'Sibling column',
    ], $owner)['board_columns'][0];
    $card = $this->request('/create-card', 201, $column + ['title' => 'Private card'], $owner)['cards'][0];
    $target = $column + ['card_id' => $card['card_id']];

    $this->request('/cards?board_id=' . $column['board_id'], 404, cookie: $other);
    $this->request('/create-card', 404, $column + ['title' => 'Wrong owner'], $other);
    $this->request('/create-card', 404, [
      'board_id' => $column['board_id'],
      'column_id' => $otherColumn['column_id'],
      'title' => 'Wrong column',
    ], $owner);
    $this->request('/edit-card', 404, [
      'board_id' => $column['board_id'],
      'column_id' => $sibling['column_id'],
      'card_id' => $card['card_id'],
      'title' => 'Wrong card',
    ], $owner);
    $this->request('/delete-card', 404, $target, $other);
  }

  private function register(): string
  {
    $this->request('/register', 201, [
      'email' => bin2hex(random_bytes(8)) . '@example.test',
      'password' => 'test-password',
      'name' => 'Card test user',
    ]);
    $headers = implode("\n", http_get_last_response_headers() ?? []);
    self::assertSame(1, preg_match('/^Set-Cookie:\s*([^;]+)/mi', $headers, $matches));

    return $matches[1];
  }

  private function createColumn(string $cookie): array
  {
    $board = $this->request('/create-board', 201, ['title' => 'Card test board'], $cookie)['boards'][0];

    return $this->addColumn($cookie, $board['board_id'], 0);
  }

  private function addColumn(string $cookie, int $boardId, int $position): array
  {
    $column = $this->request('/create-board-column', 201, [
      'board_id' => $boardId,
      'ordinal_position' => $position,
      'title' => 'Card test column',
    ], $cookie)['board_columns'][0];

    return ['board_id' => $boardId, 'column_id' => $column['column_id']];
  }

  private function columnTitles(array $cards, int $columnId): array
  {
    return array_column(array_filter($cards, static fn (array $card): bool => $card['column_id'] === $columnId), 'title');
  }

  private function request(string $path, int $status, ?array $data = null, ?string $cookie = null): array
  {
    $headers = ['Accept: application/json', 'Content-Type: application/json'];
    if ($cookie !== null) {
      $headers[] = 'Cookie: ' . $cookie;
    }
    $context = stream_context_create(['http' => [
      'method' => $data === null ? 'GET' : 'POST',
      'header' => $headers,
      'content' => $data === null ? '' : json_encode($data, JSON_THROW_ON_ERROR),
      'ignore_errors' => true,
      'timeout' => 5,
    ]]);
    $baseUrl = getenv('TEST_BASE_URL') ?: 'http://nginx';
    $body = file_get_contents(rtrim($baseUrl, '/') . '/api' . $path, false, $context);
    $response = http_get_last_response_headers()[0] ?? '';
    self::assertStringContainsString(' ' . $status . ' ', $response, $path . ': ' . $body);

    return json_decode($body, true, flags: JSON_THROW_ON_ERROR);
  }
}
