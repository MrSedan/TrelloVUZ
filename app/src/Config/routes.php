<?php

declare(strict_types=1);

use App\Library\Api\BoardController;
use App\Library\Api\DemoController;
use App\Library\Api\FrontendController;
use App\Library\Api\HealthController;
use App\Library\Framework\Routing\Router;

$router = new Router();
$frontend = new FrontendController();
$router->add('GET', '/', [$frontend, 'index']);
$router->add('GET', '/index.php', [$frontend, 'index']);
$router->add('GET', '/login', [$frontend, 'index']);
$router->add('GET', '/register', [$frontend, 'index']);
$router->add('GET', '/auth', [$frontend, 'auth']);
$router->add('POST', '/note-created', [$frontend, 'noteCreated']);
$router->add('POST', '/register', [$frontend, 'register']);
$router->add('POST', '/login', [$frontend, 'login']);
$router->add('POST', '/logout', [$frontend, 'logout']);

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

$router->add('GET', '/health', [new HealthController(), 'index']);
$router->add('GET', '/health.php', [new HealthController(), 'index']);
$router->add('GET', '/demo/error.php', [new DemoController(), 'error']);
$router->add('GET', '/demo/slow.php', [new DemoController(), 'slow']);
$router->add('GET', '/demo/cpu.php', [new DemoController(), 'cpu']);

return $router;
