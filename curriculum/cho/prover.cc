// Точный перебор задач на жизнь и смерть: df-pn с зонами доказательства. Собирает его prover.ts.
//
// Правила те же, что в solver.ts. Ходят только внутри области, за ней всё принадлежит нападающему.
// Повтор позиции и сэки это жизнь. Предела глубины нет: «не сняли» значит «не снимут».
//
// Три мысли не наши:
// — числа доказательства: идём туда, где до ответа ближе всего (Nagai, df-pn);
// — жизнь через повтор верна только на своём пути, её помним вместе с путём (Kishimoto, Müller);
// — пропустил ход и всё равно проиграл: ходы вне зоны этого доказательства тоже проигрывают (Shih и др., RZS).
#include <mach/mach.h>
#include <node_api.h>
#include <cstdint>
#include <cstdlib>
#include <cstring>
#include <memory>
#include <vector>

typedef unsigned __int128 Set;
typedef uint64_t u64;
typedef uint32_t u32;

namespace {
constexpr int STRIDE = 21, CELLS = 21 * 15;
constexpr int OUTSIDE = 3, FAR = 4;
constexpr int AROUND[4] = {1, -1, STRIDE, -STRIDE};
constexpr u32 INF = 0x3fffffff;
constexpr int FREE = 0xffff;
constexpr int LONGEST = 1500;
constexpr int NEVER = 99;
constexpr int MOST = 127;

inline Set bit(int i) { return (Set)1 << i; }
inline int first(Set s) {
  const u64 low = (u64)s;
  return low ? __builtin_ctzll(low) : 64 + __builtin_ctzll((u64)(s >> 64));
}
inline int count(Set s) { return __builtin_popcountll((u64)s) + __builtin_popcountll((u64)(s >> 64)); }
inline u64 mix(u64 x) {
  x ^= x >> 30; x *= 0xbf58476d1ce4e5b9ull;
  x ^= x >> 27; x *= 0x94d049bb133111ebull;
  return x ^ (x >> 31);
}

/** Чьи камни где. Нападающий 0, защита 1. */
struct Spot {
  Set own[2];
  u64 hash;
  int8_t ko;
  /** Сколько раз можно отбить ко сразу: плюс у нападающего, минус у защиты. */
  int8_t threats;
};
struct Node {
  Spot spot;
  u64 key;
  Set zone;
  u32 pn, dn;
  uint16_t from, length;
  int8_t move;
  /** Кто ходит. */
  uint8_t side;
  /** Конец: 1 сняли или ушла, 2 два глаза. Зону считаем, когда понадобится. */
  uint8_t end;
};
/** Ровно 32 байта. Длина взятия нужна, только когда сняли, и лежит тогда на месте dn: он всё равно бесконечный. */
struct Entry {
  Set zone;
  u64 key;
  u32 pn, dn;
};
constexpr u32 TAKEN = 0x40000000;
struct Loop {
  u64 key;
  uint16_t from;
};

/**
 * Память о положениях одна на весь процесс, 128 МБ. Чтобы задачи не путались, у каждой своя соль в ключах.
 * PROVER_SLOTS: степень двойки. Для трудных задач 24, это 512 МБ.
 */
std::vector<Entry>& memory() {
  static std::vector<Entry> table([] {
    const char* own = getenv("PROVER_SLOTS");
    const int power = own ? atoi(own) : 22;
    return (size_t)1 << (power < 16 || power > 26 ? 22 : power);
  }());
  return table;
}

/** Больше этого сверх таблицы процесс занимать не должен: лучше остановиться, чем повесить компьютер. */
constexpr u64 MOST_MEMORY = 1400ull << 20;
bool isHeavy() {
  task_vm_info_data_t info;
  mach_msg_type_number_t size = TASK_VM_INFO_COUNT;
  if (task_info(mach_task_self(), TASK_VM_INFO, (task_info_t)&info, &size) != KERN_SUCCESS) return true;
  return info.phys_footprint > MOST_MEMORY + memory().size() * sizeof(Entry);
}

u64 salts = 0;

class Prover {
 public:
  long long nodes = 0, limit = 0;
  bool isStopped = false;

  Prover(const int8_t* cells, const int32_t* area, int areas, const int32_t* stones, int count_, int target)
      : target_(target), table_(memory()), mask_(table_.size() - 1), loops_(1 << 16), path_(1 << 13) {
    const u64 salt = mix(++salts * 0x9e3779b97f4a7c15ull);
    memset(index_, -1, sizeof index_);
    auto add = [&](int at) {
      if (index_[at] >= 0) return;
      if (n_ >= MOST) { isBroken = true; return; }
      at_[n_] = at;
      index_[at] = n_++;
    };
    for (int i = 0; i < areas; i++) add(area[i]);
    areas_ = n_;
    for (int at = 0; at < CELLS; at++) if (cells[at] == 1 || cells[at] == 2) add(at);
    area_ = ((Set)1 << areas_) - 1;
    for (int i = 0; i < n_; i++) {
      near_[i] = 0;
      for (int step : AROUND) if (index_[at_[i] + step] >= 0) near_[i] |= bit(index_[at_[i] + step]);
      for (int k = 0; k < 2; k++) zobrist_[k][i] = mix(salt + 0x9e3779b97f4a7c15ull * (i * 2 + k + 1));
    }
    zobrist_[0][MOST] = salt;
    for (int i = 0; i < count_; i++) stones_ |= bit(index_[stones[i]]);
  }
  bool isBroken = false;

  /** -1: не хватило limit; 0: не снимут; иначе длина взятия плюс один. */
  int solve(const int8_t* cells, int ko, int threats, int side) {
    Spot spot{};
    far_ = safe_ = 0;
    for (int i = 0; i < n_; i++) {
      const int cell = cells[at_[i]];
      if (cell == 1 || cell == 2) {
        const int who = cell == target_;
        spot.own[who] |= bit(i);
        spot.hash ^= zobrist_[who][i];
      }
      for (int step : AROUND) {
        const int near = cells[at_[i] + step];
        if (near == FAR) far_ |= bit(i);
        // Камень нападающего снаружи: его не снять, и свои рядом с ним тоже дышат.
        else if (near == 3 - target_ && index_[at_[i] + step] < 0) safe_ |= bit(i);
      }
    }
    // Край области для защиты закрыт, но человек мог на него сходить: тогда снаружи там встали чужие камни.
    safe_ |= far_;
    const u64 rim = mix((u64)far_ ^ mix((u64)(far_ >> 64) + 77) ^ mix((u64)safe_ + 1234567) ^ mix((u64)(safe_ >> 64) + 7654321));
    spot.hash ^= rim ^ zobrist_[0][MOST];
    spot.ko = ko < 0 ? -1 : index_[ko];
    spot.threats = threats;
    Node root;
    make(root, spot, side, -1);
    isStopped = false;
    if (root.pn && root.dn) {
      memset(path_.data(), 0, path_.size() * sizeof(Loop));
      search(root, INF, INF, 0, 0x1234567);
      if (isStopped || (root.pn && root.dn)) return -1;
    }
    return root.pn ? 0 : root.length + 1;
  }

 private:
  const int target_;
  int n_ = 0, areas_ = 0;
  int at_[MOST + 1];
  int index_[CELLS];
  Set near_[MOST + 1];
  u64 zobrist_[2][MOST + 1];
  Set area_ = 0, stones_ = 0;
  /** У кого рядом пустота снаружи: far_ для защиты, safe_ для нападающего. */
  Set far_ = 0, safe_ = 0;
  inline Set open(int side) const { return side ? far_ : safe_; }
  std::vector<Entry>& table_;
  const size_t mask_;
  std::vector<Loop> loops_, path_;
  std::vector<std::unique_ptr<Node[]>> stack_;

  /** Цепочка от start и всё, что рядом с ней. */
  inline Set chain(Set own, Set start, Set& around) const {
    Set done = start, left = start;
    around = 0;
    while (left) {
      const int i = first(left);
      left &= left - 1;
      around |= near_[i];
      const Set more = near_[i] & own & ~done;
      done |= more;
      left |= more;
    }
    return done;
  }

  bool play(const Spot& from, int at, int side, Spot& to) const {
    const Set all = from.own[0] | from.own[1];
    const Set here = bit(at);
    const bool isRetake = at == from.ko;
    if (all & here) return false;
    if (isRetake && (side == 0 ? from.threats <= 0 : from.threats >= 0)) return false;
    if (side == 1 && (far_ & here)) return false;
    to = from;
    to.own[side] |= here;
    to.hash ^= zobrist_[side][at];
    Set taken = 0;
    const Set free = ~(all | here);
    Set foes = near_[at] & from.own[1 - side];
    while (foes) {
      Set around;
      const Set group = chain(from.own[1 - side], foes & -foes, around);
      foes &= ~group;
      if (!(around & free) && !(group & open(1 - side))) taken |= group;
    }
    if (taken) {
      to.own[1 - side] &= ~taken;
      for (Set left = taken; left; left &= left - 1) to.hash ^= zobrist_[1 - side][first(left)];
    } else if (!(near_[at] & free) && !(here & open(side))) {
      Set around;
      const Set group = chain(to.own[side], here, around);
      if (!(around & free) && !(group & open(side))) return false;
    }
    to.ko = -1;
    if (taken && !(taken & (taken - 1)) && !(near_[at] & to.own[side])) {
      const Set empty = near_[at] & ~(to.own[0] | to.own[1]);
      if (count(empty) == 1 && !(here & open(side))) to.ko = first(taken);
    }
    if (isRetake) to.threats += side == 0 ? -1 : 1;
    return true;
  }
  /** Сколько пунктов занять, чтобы снять всю группу. */
  int fill(const Spot& spot) const {
    const Set left = stones_ & spot.own[1];
    if (!left) return 0;
    Set around;
    const Set group = chain(spot.own[1], left, around);
    if (group & far_) return NEVER;
    const int free = count(around & ~(spot.own[0] | spot.own[1]));
    return free ? free : 1;
  }

  /** Безусловная жизнь (Бенсон). alive: на чём она держится. */
  bool eyes(const Spot& spot, Set* alive) const {
    const Set own = spot.own[1];
    Set chains[32], rooms[40];
    u32 nears[40], vitals[40];
    int many = 0, found = 0;
    Set left = own;
    while (left) {
      Set around;
      const Set group = chain(own, left & -left, around);
      left &= ~group;
      if (!(group & area_)) continue;
      if (many == 31) return false;
      chains[many++] = group;
    }
    if (!many) return false;
    const Set every = (bit(n_ - 1) - 1) | bit(n_ - 1);
    const Set empty = every & ~(spot.own[0] | spot.own[1]);
    left = every & ~own;
    while (left) {
      Set around;
      const Set room = chain(every & ~own, left & -left, around);
      left &= ~room;
      if (room & safe_ || !(around & own) || found == 40) continue;
      u32 near = 0, vital = ~0u;
      for (int c = 0; c < many; c++) {
        if (!(around & chains[c])) continue;
        near |= 1u << c;
      }
      for (Set e = room & empty; e && vital; e &= e - 1) {
        u32 touching = 0;
        const Set by = near_[first(e)] & own;
        for (int c = 0; c < many; c++) if (by & chains[c]) touching |= 1u << c;
        vital &= touching;
      }
      if (!vital) continue;
      rooms[found] = room;
      nears[found] = near;
      vitals[found++] = vital;
    }
    if (found < 2) return false;
    u32 good = (1u << many) - 1;
    u64 live = ((u64)1 << found) - 1;
    for (;;) {
      u32 kept = 0;
      for (int c = 0; c < many; c++) {
        if (!(good >> c & 1)) continue;
        int k = 0;
        for (int r = 0; r < found; r++) if (live >> r & 1 && vitals[r] >> c & 1) k++;
        if (k >= 2) kept |= 1u << c;
      }
      u64 rest = 0;
      for (int r = 0; r < found; r++) if (live >> r & 1 && !(nears[r] & ~kept)) rest |= (u64)1 << r;
      const bool isSame = kept == good && rest == live;
      good = kept;
      live = rest;
      if (isSame) break;
    }
    bool isAlive = false;
    for (int c = 0; c < many; c++) if (good >> c & 1 && chains[c] & stones_) isAlive = true;
    if (isAlive && alive) {
      *alive = 0;
      for (int c = 0; c < many; c++) if (good >> c & 1) *alive |= chains[c];
      for (int r = 0; r < found; r++) if (live >> r & 1) *alive |= rooms[r];
    }
    return isAlive;
  }

  // ——— Зоны. За пределами зоны доска может быть любой, а доказательство останется верным.

  /** Цепочка и одно дыхание, лучше уже из зоны: ходом извне её не снять. */
  void hold(const Spot& spot, int at, int side, Set except, Set& zone) const {
    Set around;
    const Set group = chain(spot.own[side], bit(at), around);
    zone |= group;
    if (group & open(side)) return;
    const Set free = around & ~(spot.own[0] | spot.own[1]) & ~except;
    if (free && !(free & zone)) zone |= free & -free;
  }
  /** Цепочка и всё вокруг: видно, что дыханий больше нет. */
  void closed(const Spot& spot, int at, int side, Set& zone) const {
    Set around;
    const Set group = chain(spot.own[side], bit(at), around);
    zone |= group | around;
  }
  /** Ход сделает то же самое на любой доске с этой зоной. */
  void zoneMove(const Spot& before, const Spot& after, int at, int side, bool isWinner, Set& zone) const {
    zone |= bit(at);
    bool isTaking = false;
    for (Set left = near_[at] & before.own[1 - side]; left; left &= left - 1) {
      const int foe = first(left);
      if (after.own[1 - side] & bit(foe)) hold(after, foe, 1 - side, 0, zone);
      else {
        closed(before, foe, 1 - side, zone);
        isTaking = true;
      }
    }
    if (isTaking) zone |= near_[at];
    else if (isWinner) hold(after, at, side, 0, zone);
  }
  /** Ходит проигравший: извне он зону не тронет, а что внутри неё запрещено, запрещено везде. */
  void settle(const Spot& spot, int loser, Set& zone) const {
    const int winner = 1 - loser;
    const Set full = spot.own[0] | spot.own[1];
    for (;;) {
      const Set was = zone;
      for (Set left = was & spot.own[winner]; left;) {
        Set around;
        const Set group = chain(spot.own[winner], left & -left, around);
        left &= ~group;
        hold(spot, first(group), winner, 0, zone);
      }
      for (Set left = was & area_ & ~full; left; left &= left - 1) {
        const int at = first(left);
        if (near_[at] & ~full || open(loser) & bit(at) || !isBarred(spot, at, loser)) continue;
        zone |= near_[at];
        for (Set k = near_[at]; k; k &= k - 1) {
          const int near = first(k);
          if (spot.own[loser] & bit(near)) closed(spot, near, loser, zone);
          else hold(spot, near, winner, bit(at), zone);
        }
      }
      if (zone == was) return;
    }
  }
  bool isBarred(const Spot& spot, int at, int side) const {
    const Set free = ~(spot.own[0] | spot.own[1] | bit(at));
    for (Set k = near_[at]; k; k &= k - 1) {
      const int near = first(k);
      const int who = spot.own[side] & bit(near) ? side : 1 - side;
      Set around;
      const Set group = chain(spot.own[who], bit(near), around);
      const bool breathes = (around & free) || (group & open(who));
      if (who == side ? breathes : !breathes) return false;
    }
    return true;
  }
  Set zoneOf(Node& node) const {
    if (node.end == 1) {
      node.zone = stones_;
      for (Set left = stones_ & node.spot.own[1]; left; left &= left - 1) closed(node.spot, first(left), 1, node.zone);
    } else if (node.end == 2) eyes(node.spot, &node.zone);
    node.end = 0;
    return node.zone;
  }

  // ——— Поиск.

  static u64 keyOf(const Spot& spot, int side, int threats) {
    const u64 key = mix(spot.hash + (u64)((spot.ko + 1) * 64 + (threats + 16) * 2 + side) * 0x9e3779b97f4a7c15ull);
    return key ? key : 1;
  }
  Entry* find(u64 key) {
    for (int k = 0; k < 4; k++) {
      Entry& own = table_[(key + k) & mask_];
      if (own.key == key) return &own;
    }
    return nullptr;
  }
  void make(Node& node, const Spot& spot, int side, int move) {
    node.spot = spot;
    node.side = side;
    node.move = move;
    node.key = keyOf(spot, side, spot.threats);
    node.from = FREE;
    node.length = 0;
    node.end = 0;
    node.zone = 0;
    if (Entry* own = find(node.key)) return take(node, *own);
    // Сняли, хотя ко-угроз было меньше: с лишними тем более. И наоборот.
    for (int threats = -3; threats <= 1; threats++) {
      if (threats == spot.threats) continue;
      Entry* own = find(keyOf(spot, side, threats));
      if (own && (threats < spot.threats ? !own->pn : !own->dn)) return take(node, *own);
    }
    const int need = fill(spot);
    if (!need || (need == 1 && side == 0 && spot.ko < 0)) {
      node.pn = 0;
      node.dn = INF;
      node.length = need ? 1 : 0;
      node.end = 1;
    } else if (need == NEVER || (side == 0 && eyes(spot, nullptr))) {
      node.pn = INF;
      node.dn = 0;
      node.end = need == NEVER ? 1 : 2;
    } else {
      node.pn = side == 0 ? need : need + 1;
      node.dn = 1;
    }
  }
  static void take(Node& node, const Entry& own) {
    node.pn = own.pn;
    node.dn = own.pn ? own.dn : INF;
    node.length = own.pn ? 0 : own.dn & 0xffff;
    node.zone = own.zone;
  }
  void keep(const Node& node) {
    Entry* slot = find(node.key);
    if (!slot) {
      u64 least = ~0ull;
      for (int k = 0; k < 4; k++) {
        Entry& own = table_[(node.key + k) & mask_];
        const u64 price = !own.key ? 0 : !own.pn || !own.dn ? 1ull << 40 : (u64)own.pn + own.dn;
        if (price < least) {
          least = price;
          slot = &own;
        }
      }
      if (least == 1ull << 40) slot = &table_[(node.key + (nodes & 3)) & mask_];
    }
    *slot = {node.zone, node.key, node.pn, node.pn ? node.dn : TAKEN | node.length};
  }

  int children(const Node& node, Node* list) {
    int many = 0;
    for (int at = 0; at < areas_; at++) {
      Spot next;
      if (!play(node.spot, at, node.side, next)) continue;
      make(list[many], next, 1 - node.side, at);
      if (node.side == 0 ? !list[many].pn : !list[many].dn) {
        list[0] = list[many];
        return 1;
      }
      many++;
    }
    Spot next = node.spot;
    next.ko = -1;
    make(list[many++], next, 1 - node.side, -1);
    return many;
  }

  int onPath(u64 key) const {
    for (size_t k = key & (path_.size() - 1); path_[k].key; k = (k + 1) & (path_.size() - 1))
      if (path_[k].key == key) return path_[k].from;
    return -1;
  }

  void refresh(Node& child, u64 trail) {
    if (!child.pn || (!child.dn && child.from == FREE)) return;
    const int at = onPath(child.key);
    const u64 twin = mix(trail ^ child.key);
    if (at >= 0) {
      loop(child, at);
      return;
    }
    if (Entry* own = find(child.key)) {
      take(child, *own);
      child.from = FREE;
      if (!child.pn || !child.dn) return;
    }
    const Loop& own = loops_[twin & (loops_.size() - 1)];
    if (own.key == twin) loop(child, own.from);
  }
  void loop(Node& child, int from) const {
    child.pn = INF;
    child.dn = 0;
    child.from = from;
    child.zone = area_;
  }

  void search(Node& node, u32 maxPn, u32 maxDn, int ply, u64 trail) {
    if (++nodes > limit || ply >= LONGEST || (!(nodes & 0xfffff) && isHeavy())) {
      isStopped = true;
      return;
    }
    const bool isAttack = node.side == 0;
    const u64 own = mix(trail + node.key * 3);
    size_t place = node.key & (path_.size() - 1);
    while (path_[place].key) place = (place + 1) & (path_.size() - 1);
    path_[place] = {node.key, (uint16_t)ply};
    while ((int)stack_.size() <= ply) stack_.emplace_back(new Node[areas_ + 1]);
    Node* list = stack_[ply].get();
    int many = children(node, list);
    bool isCut = list[many - 1].move >= 0;
    for (;;) {
      if (!isCut) {
        Node& pass = list[many - 1];
        refresh(pass, own);
        if (pass.from == FREE && (isAttack ? !pass.dn : !pass.pn)) {
          zoneOf(pass);
          settle(node.spot, node.side, pass.zone);
          int kept = 0;
          for (int i = 0; i < many; i++)
            if (list[i].move < 0 || pass.zone & bit(list[i].move)) {
              if (kept != i) list[kept] = list[i];
              kept++;
            }
          many = kept;
          isCut = true;
        }
      }
      u32 least = INF, second = INF, most = 0;
      int open = 0, from = isAttack ? FREE : -1, length = isAttack ? 0xfff0 : 0;
      Node* best = nullptr;
      for (int i = 0; i < many; i++) {
        Node& child = list[i];
        refresh(child, own);
        const u32 mine = isAttack ? child.pn : child.dn, theirs = isAttack ? child.dn : child.pn;
        if (!best || mine < least || (mine == least && theirs > (isAttack ? best->dn : best->pn))) {
          if (best) second = least;
          least = mine;
          best = &child;
        } else if (mine < second) second = mine;
        if (theirs) {
          open++;
          if (theirs > most) most = theirs;
        }
        if (isAttack) {
          if (!child.dn && child.from < from) from = child.from;
          if (!child.pn && child.length + 1 < length) length = child.length + 1;
        } else {
          if (!child.dn && child.from > from) from = child.from;
          if (!child.pn && child.length + 1 > length) length = child.length + 1;
        }
      }
      // Складывать нельзя: одни и те же ветки сойдутся и будут сосчитаны много раз.
      const u32 total = open ? std::min(most + open - 1, INF) : 0;
      node.pn = isAttack ? least : total;
      node.dn = isAttack ? total : least;
      if (!node.pn) {
        node.dn = INF;
        node.length = length;
      } else if (!node.dn) {
        node.pn = INF;
        // Повтор начался здесь или дальше: доказательство полное.
        node.from = from >= ply ? FREE : from;
      }
      if (!node.pn || !node.dn) {
        finish(node, list, many, from);
        break;
      }
      if (node.pn >= maxPn || node.dn >= maxDn) break;
      const u32 near = second >= INF ? INF : second + 1 + (second >> 2), room = open - 1;
      if (isAttack) search(*best, std::min(maxPn, near), maxDn - room, ply + 1, own);
      else search(*best, maxPn - room, std::min(maxDn, near), ply + 1, own);
      if (isStopped) return;
    }
    path_[place].key = 0;
    if (!node.dn && node.from != FREE) {
      const u64 twin = mix(trail ^ node.key);
      loops_[twin & (loops_.size() - 1)] = {twin, node.from};
    } else keep(node);
  }

  void finish(Node& node, Node* list, int many, int from) {
    // Жизнь через повтор держится на всём пути: зону не сужаем.
    if (!node.dn && from != FREE) {
      node.zone = area_;
      return;
    }
    const bool isTaken = !node.pn;
    Set zone = 0;
    if (isTaken == (node.side == 0)) {
      Node* best = nullptr;
      for (int i = 0; i < many; i++) {
        Node& child = list[i];
        if (isTaken ? child.pn != 0 : child.dn != 0 || child.from != FREE) continue;
        if (!best || (isTaken && child.length < best->length)) best = &child;
      }
      zone = zoneOf(*best);
      if (best->move >= 0) zoneMove(node.spot, best->spot, best->move, node.side, true, zone);
    } else {
      for (int i = 0; i < many; i++) {
        zone |= zoneOf(list[i]);
        if (list[i].move >= 0) zoneMove(node.spot, list[i].spot, list[i].move, node.side, false, zone);
      }
      settle(node.spot, node.side, zone);
    }
    node.zone = zone & area_;
  }
};

// ——— Мост в Node.

int32_t intOf(napi_env env, napi_value value) {
  int32_t out = 0;
  napi_get_value_int32(env, value, &out);
  return out;
}
template <class T>
T* arrayOf(napi_env env, napi_value value, size_t* length = nullptr) {
  napi_typedarray_type type;
  size_t many, offset;
  void* data;
  napi_value buffer;
  napi_get_typedarray_info(env, value, &type, &many, &data, &buffer, &offset);
  if (length) *length = many;
  return (T*)data;
}
/** create(cells, area, stones, target) */
napi_value Create(napi_env env, napi_callback_info info) {
  size_t argc = 4, areas, stones;
  napi_value argv[4], out;
  napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr);
  const int32_t* area = arrayOf<int32_t>(env, argv[1], &areas);
  const int32_t* stone = arrayOf<int32_t>(env, argv[2], &stones);
  auto* own = new Prover(arrayOf<int8_t>(env, argv[0]), area, areas, stone, stones, intOf(env, argv[3]));
  if (own->isBroken || isHeavy()) {
    const char* why = own->isBroken ? "область больше 127 пунктов" : "занято больше полутора гигабайт памяти";
    delete own;
    napi_throw_error(env, nullptr, why);
    return nullptr;
  }
  napi_create_external(env, own, [](napi_env, void* data, void*) { delete (Prover*)data; }, nullptr, &out);
  return out;
}
/** solve(own, cells, ko, threats, side, limit) */
napi_value Solve(napi_env env, napi_callback_info info) {
  size_t argc = 6;
  napi_value argv[6], out;
  napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr);
  Prover* own;
  napi_get_value_external(env, argv[0], (void**)&own);
  double limit;
  napi_get_value_double(env, argv[5], &limit);
  own->limit = own->nodes + (long long)limit;
  napi_create_int32(env, own->solve(arrayOf<int8_t>(env, argv[1]), intOf(env, argv[2]), intOf(env, argv[3]), intOf(env, argv[4])), &out);
  return out;
}
napi_value Nodes(napi_env env, napi_callback_info info) {
  size_t argc = 1;
  napi_value argv[1], out;
  napi_get_cb_info(env, info, &argc, argv, nullptr, nullptr);
  Prover* own;
  napi_get_value_external(env, argv[0], (void**)&own);
  napi_create_double(env, (double)own->nodes, &out);
  return out;
}
napi_value Init(napi_env env, napi_value exports) {
  const std::pair<const char*, napi_callback> all[] = {{"create", Create}, {"solve", Solve}, {"nodes", Nodes}};
  for (const auto& [name, call] : all) {
    napi_value value;
    napi_create_function(env, name, NAPI_AUTO_LENGTH, call, nullptr, &value);
    napi_set_named_property(env, exports, name, value);
  }
  return exports;
}
}  // namespace
NAPI_MODULE(prover, Init)
