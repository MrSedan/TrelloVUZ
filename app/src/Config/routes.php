<?php

declare(strict_types=1);

use App\Library\Api\BoardController;
use App\Library\Api\DemoController;
use App\Library\Api\FrontendController;
use App\Library\Api\HealthController;
use App\Library\Framework\Routing\Router;

$router = new Router();
$frontend = new FrontendController();
$router->add('GET', '/api/auth', [$frontend, 'auth']);
$router->add('POST', '/api/register', [$frontend, 'register']);
$router->add('POST', '/api/login', [$frontend, 'login']);
$router->add('POST', '/api/logout', [$frontend, 'logout']);

$boards = new BoardController();
$router->add('GET', '/api/boards', [$boards, 'boardsAction']);
$router->add('POST', '/api/create-board', [$boards, 'createBoardAction']);
$router->add('POST', '/api/edit-board', [$boards, 'editBoardAction']);
$router->add('POST', '/api/delete-board', [$boards, 'deleteBoardAction']);
$router->add('GET', '/api/board-columns', [$boards, 'boardColumnsAction']);
$router->add('POST', '/api/create-board-column', [$boards, 'createBoardColumnAction']);
$router->add('POST', '/api/edit-board-column', [$boards, 'editBoardColumnAction']);
$router->add('POST', '/api/delete-board-column', [$boards, 'deleteBoardColumnAction']);
$router->add('POST', '/api/new-ordinal-positions', [$boards, 'newOrdinalPositionsAction']);
$router->add('GET', '/api/cards', [$boards, 'cardsAction']);
$router->add('POST', '/api/create-card', [$boards, 'createCardAction']);
$router->add('POST', '/api/edit-card', [$boards, 'editCardAction']);
$router->add('POST', '/api/delete-card', [$boards, 'deleteCardAction']);
$router->add('POST', '/api/move-card', [$boards, 'moveCardAction']);
$router->add('POST', '/api/order-column-cards', [$boards, 'moveCardAction']);
$router->add('POST', '/api/frontend/move-board-column-left', static fn () => $boards->moveBoardColumnAction(-1));
$router->add('POST', '/api/frontend/move-board-column-right', static fn () => $boards->moveBoardColumnAction(1));

$router->add('GET', '/api/health', [new HealthController(), 'index']);
$demo = new DemoController();
$router->add('GET', '/api/demo/error', [$demo, 'error']);
$router->add('GET', '/api/demo/slow', [$demo, 'slow']);
$router->add('GET', '/api/demo/cpu', [$demo, 'cpu']);

return $router;
