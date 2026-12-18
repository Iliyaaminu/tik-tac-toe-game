(function () {
  // All 8 ways to win (by tile index 0-8)
  var LINES = [
    [0, 1, 2], [3, 4, 5], [6, 7, 8],
    [0, 3, 6], [1, 4, 7], [2, 5, 8],
    [0, 4, 8], [2, 4, 6]
  ];

  var boardEl = document.getElementById('board');
  var statusEl = document.getElementById('status');

  var board, turn, over;
  var mode = 'friend';
  var scores = { X: 0, O: 0, D: 0 };
  var locked = false; // true while the bot is "thinking"

  var X_SVG =
    '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<path class="mark" pathLength="1" d="M10 10 L90 90"/>' +
    '<path class="mark" pathLength="1" d="M90 10 L10 90"/></svg>';
  var O_SVG =
    '<svg viewBox="0 0 100 100" aria-hidden="true">' +
    '<circle class="mark" pathLength="1" cx="50" cy="50" r="42" transform="rotate(-90 50 50)"/></svg>';

  // Create the 9 tiles
  var tiles = [];
  for (var i = 0; i < 9; i++) {
    var t = document.createElement('button');
    t.type = 'button';
    t.className = 'tile';
    t.setAttribute('role', 'gridcell');
    t.dataset.i = i;
    t.addEventListener('click', onTile);
    boardEl.appendChild(t);
    tiles.push(t);
  }

  function winnerOf(b) {
    for (var k = 0; k < LINES.length; k++) {
      var l = LINES[k];
      if (b[l[0]] && b[l[0]] === b[l[1]] && b[l[0]] === b[l[2]]) {
        return { p: b[l[0]], line: l };
      }
    }
    return null;
  }

  function labels() {
    document.getElementById('n-X').textContent = mode === 'friend' ? 'Player X' : 'You (X)';
    document.getElementById('n-O').textContent = mode === 'friend' ? 'Player O' : 'Bot (O)';
  }

  function render() {
    tiles.forEach(function (t, i) {
      var v = board[i];
      t.className = 'tile' + (v ? ' filled ' + v : '');
      t.innerHTML = v === 'X' ? X_SVG : v === 'O' ? O_SVG : '';
      t.disabled = over || !!v || locked;
      t.setAttribute(
        'aria-label',
        'Row ' + (Math.floor(i / 3) + 1) + ', column ' + (i % 3 + 1) + ': ' + (v || 'empty')
      );
    });
    document.getElementById('card-X').classList.toggle('active', !over && turn === 'X');
    document.getElementById('card-O').classList.toggle('active', !over && turn === 'O');
    ['X', 'O', 'D'].forEach(function (k) {
      document.getElementById('s-' + k).textContent = scores[k];
    });
    labels();
  }

  function say(msg) { statusEl.textContent = msg; }

  function newRound() {
    board = Array(9).fill(null);
    turn = 'X';
    over = false;
    locked = false;
    render();
    say(mode === 'friend' ? 'X goes first' : 'Your move');
  }

  function place(i) {
    board[i] = turn;
    var w = winnerOf(board);

    if (w) {
      over = true;
      scores[w.p]++;
      render();
      w.line.forEach(function (n) { tiles[n].classList.add('win'); });
      say(mode === 'friend'
        ? w.p + ' wins this round!'
        : (w.p === 'X' ? 'You win!' : 'The bot wins this round'));
      return;
    }

    if (board.every(Boolean)) {
      over = true;
      scores.D++;
      render();
      say('It\u2019s a draw');
      return;
    }

    turn = turn === 'X' ? 'O' : 'X';
    render();

    if (mode !== 'friend' && turn === 'O') {
      locked = true;
      render();
      say('Bot is thinking\u2026');
      setTimeout(function () {
        locked = false;
        place(botMove());
      }, 450);
    } else {
      say(mode === 'friend' ? turn + '\u2019s turn' : 'Your move');
    }
  }

  function onTile(e) {
    var i = +e.currentTarget.dataset.i;
    if (over || board[i] || locked) return;
    place(i);
  }

  function empties(b) {
    var r = [];
    b.forEach(function (v, i) { if (!v) r.push(i); });
    return r;
  }

  // Minimax: the bot (O) tries to maximise its score, you (X) to minimise it
  function minimax(b, player, depth) {
    var w = winnerOf(b);
    if (w) return w.p === 'O' ? 10 - depth : depth - 10;
    var free = empties(b);
    if (!free.length) return 0;

    var best = player === 'O' ? -Infinity : Infinity;
    for (var k = 0; k < free.length; k++) {
      b[free[k]] = player;
      var s = minimax(b, player === 'O' ? 'X' : 'O', depth + 1);
      b[free[k]] = null;
      best = player === 'O' ? Math.max(best, s) : Math.min(best, s);
    }
    return best;
  }

  function botMove() {
    var free = empties(board);

    // Easy bot plays a random move 70% of the time
    if (mode === 'easy' && Math.random() < 0.7) {
      return free[Math.floor(Math.random() * free.length)];
    }

    var bestScore = -Infinity;
    var moves = [];
    free.forEach(function (i) {
      board[i] = 'O';
      var s = minimax(board, 'X', 1);
      board[i] = null;
      if (s > bestScore) { bestScore = s; moves = [i]; }
      else if (s === bestScore) { moves.push(i); }
    });
    return moves[Math.floor(Math.random() * moves.length)];
  }

  // Mode buttons
  document.querySelectorAll('.modes button').forEach(function (btn) {
    btn.addEventListener('click', function () {
      mode = btn.dataset.mode;
      document.querySelectorAll('.modes button').forEach(function (b) {
        b.setAttribute('aria-pressed', String(b === btn));
      });
      scores = { X: 0, O: 0, D: 0 };
      newRound();
    });
  });

  document.getElementById('again').addEventListener('click', newRound);
  document.getElementById('reset').addEventListener('click', function () {
    scores = { X: 0, O: 0, D: 0 };
    newRound();
  });

  newRound();
})();