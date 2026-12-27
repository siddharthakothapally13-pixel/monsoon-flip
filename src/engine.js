// Keep simulation time, collision checks and scoring independent of browser rendering.
(function(exports) {
  'use strict';

  // A seed always produces the same route, including on different devices.
  function rng(seed) {
    return function() {
      seed = seed + 0x6D2B79F5 >>> 0;
      let t = Math.imul(seed ^ seed >>> 15, 1 | seed);
      t ^= t + Math.imul(t ^ t >>> 7, 61 | t);
      return ((t ^ t >>> 14) >>> 0) / 4294967296;
    };
  }

  // Each pair is one gold coin and its opposite blue reflection. Side +1 is above the road.
  function course(seed, daily) {
    const random = rng(seed), n = daily ? 12 : 10, goal = daily ? 9 : 6;
    const events = [], pairs = [];
    let t = 1.85, lane = 1;

    function add(kind, dt, side, i) {
      const event = {
        kind,
        time: t + dt,
        side,
        i,
        done: false
      };
      events.push(event);
      return event;
    }
    for (let i = 0; i < n; i++) {
      const v = i / (n - 1);
      // Teach a clear pair, a flip before a barrier and a delayed flip.
      const opening = !daily && i < 3;
      const step = (daily ? 1.02 : 1.26) - v * (daily ? .15 : .22);
      if (opening) lane = i === 1 ? -1 : 1;
      else lane = random() < .5 ? 1 : -1;
      const style = opening ? i : Math.floor(random() * 4);
      const gold = add('gold', 0, lane, i);
      const gap = step * (style === 1 || style === 2 ? 2.14 : 1.71 + random() * .24);
      if (style === 1 || style === 2) add('gate', gap * .5, style === 1 ? lane : -lane, i);
      const blue = add('blue', gap, -lane, i);
      pairs.push({
        gold,
        blue
      });
      let end = gap + step;
      if (style === 3) {
        add('gate', end, -lane, i);
        end += step;
        add('gate', end, lane, i);
      } else {
        add('gate', end, opening || style === 0 ? lane : random() < .5 ? 1 : -1, i);
      }
      t += end + step * (1.32 + random() * .19);
    }
    return {
      events,
      pairs,
      n,
      goal,
      daily,
      seed,
      finish: events[events.length - 1].time + 1.62
    };
  }

  class Run {
    constructor(seed, daily, notify = () => {}, teach = false) {
      Object.assign(this, course(seed, daily));
      Object.assign(this, {
        notify,
        teach: teach && !daily,
        waiting: false,
        side: 1,
        t: 0,
        hp: 3,
        fares: 0,
        score: 0,
        streak: 0,
        chain: 0,
        bestChain: 0,
        shield: false,
        pending: false,
        completed: 0,
        ended: false,
        flips: 0,
        dodges: 0,
        lastFlip: -5,
        immune: -5,
        perfects: 0
      });
    }

    // Ignore a blue coin if its gold partner was missed. Always handle an earlier gate first.
    nextAction() {
      for (const event of this.events) {
        if (event.done || event.kind === 'blue' && this.pairs[event.i].gold.hit === false) continue;
        const gate = event.kind === 'gate', blue = event.kind === 'blue';
        const flip = this.side !== (gate ? -event.side : event.side);
        const label = gate ? flip ? 'FLIP TO DODGE' : 'STAY CLEAR OF RED' : (flip ? 'FLIP FOR ' : 'STAY FOR ') + (blue ? 'BLUE' : 'GOLD');
        return {
          event,
          flip,
          label,
          color: gate ? flip ? '#ff95a6' : '#fff2db' : blue ? '#72faff' : '#ffe355'
        };
      }
      return {
        label: 'REACH THE FINISH!',
        color: '#ffdc4c'
      };
    }

    flip() {
      if (this.ended || !this.waiting && this.t - this.lastFlip < .135) return false;
      this.side *= -1;
      this.lastFlip = this.t;
      this.flips++;
      this.waiting = false;
      this.notify('flip');
      return true;
    }

    // Advance in small steps so each contact window can be resolved in order.
    advance(seconds) {
      if (this.ended || this.waiting) return;
      this.t = Math.min(this.finish, this.t + seconds);
      for (const e of this.events) {
        if (e.done) continue;
        const delta = this.t - e.time;
        const gate = e.kind === 'gate';
        if (delta < (gate ? -.07 : -.21)) break;
        const touch = this.side === e.side;
        if (this.teach && e.i === 0 && !gate && !touch && delta >= -.075) {
          this.waiting = true;
          return;
        }
        if (!gate && !touch && delta < .215) continue;
        if (gate && !touch && delta < .08) continue;
        e.done = true;
        e.hit = touch;
        if (gate) {
          if (touch) {
            if (this.shield) {
              this.shield = false;
              this.score += 150;
              this.notify('smash', e);
            } else if (this.t >= this.immune) {
              this.hp--;
              this.immune = this.t + 1.15;
              this.streak = 0;
              this.chain = 0;
              this.notify('crash', e);
              if (this.hp === 0) {
                this.finishRide();
                return;
              }
            }
          } else {
            this.dodges++;
            const close = e.time - this.lastFlip < .32;
            this.score += close ? 80 : 20;
            if (close) this.notify('close', e);
          }
        } else if (e.kind === 'gold') {
          this.pending = touch;
          if (touch) {
            this.score += 50;
            this.notify('gold', e);
            if (this.teach && e.i === 0) this.waiting = true;
          } else {
            this.streak = 0;
            this.chain = 0;
            this.notify('missGold', e);
          }
        } else {
          this.completed++;
          if (touch && this.pending) {
            this.fares++;
            this.chain++;
            this.streak++;
            this.bestChain = Math.max(this.bestChain, this.chain);
            const perfect = e.time - this.lastFlip < .35;
            if (perfect) this.perfects++;
            e.points = 200 + 50 * Math.min(this.chain - 1, 4) + (perfect ? 100 : 0);
            this.score += e.points;
            if (this.streak === 3) {
              e.shield = !this.shield;
              this.shield = true;
              this.streak = 0;
            }
            e.perfect = perfect;
            this.notify('bank', e);
          } else {
            this.streak = 0;
            this.chain = 0;
            if (this.pending) this.notify('missBlue', e);
          }
          this.pending = false;
          this.teach = false;
        }
      }
      if (this.t >= this.finish) this.finishRide();
    }

    finishRide() {
      this.ended = true;
      this.won = this.hp > 0 && this.fares >= this.goal;
      this.bonus = this.won ? this.hp * 100 + (this.fares === this.n ? 500 : 0) : 0;
      this.score += this.bonus;
      this.notify('end');
    }
  }
  Object.assign(exports, {
    Run,
    course,
    rng
  });
})(typeof module === 'undefined' ? window : module.exports);
