<?php

declare(strict_types=1);

namespace App\Library\Database;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

final class Board extends Model
{
  protected $table = 'boards';

  protected $primaryKey = 'board_id';

  const CREATED_AT = 'created_datetime';

  const UPDATED_AT = 'updated_datetime';

  protected $fillable = ['title', 'owner_user_id'];

  public function columns(): HasMany
  {
    return $this->hasMany(BoardColumn::class, 'board_id');
  }
}
