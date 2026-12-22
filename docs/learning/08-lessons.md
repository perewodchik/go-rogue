<!-- Файл собран: node curriculum/build-lessons.mjs -->
# Готовые уроки: 50

Диаграммы взяты из статей Sensei's Library без изменения позиций, тексты написаны заново на русском. Авторы — участники Sensei's Library, ссылки стоят под каждым уроком. Копия сайта от 21 июля 2026, обработка от 21 декабря 2026. Этот файл распространяется под [Open Content License](../../curriculum/senseis/LICENSE).

`X` чёрные, `O` белые, цифры — порядок ходов. Черта показывает край доски.

# Первые партии, 30–25 кю

## 0.04 Ко

Чёрные снимают камень ходом a. Белые могли бы сразу забрать обратно, и так без конца. Поэтому немедленно брать обратно нельзя: сначала сыграйте в другом месте.

Слева до взятия, справа после.

```text
+--------------------------- 
|. . . . . . . . . . . . . .
|. . O X . . . . . . O X . .
|. O a O X . . . . O X b X .
|. . O X . . . . . . O X . .
|. . . . . . . . . . . . . .
```

**Осторожно.** Здесь снимают больше одного камня. Это не ко, отвечать можно сразу.

```text
 ------------------------- 
 . X O O a O . X O a X O .
 . X X X O O . X X O O O .
 . . . . . . . . . . . . .
```

*Статьи: [Ko](https://senseis.xmp.net/?Ko).*

## 0.09 Атари и выход из него

Атари значит, что у группы осталось одно дыхание. Проверяйте всю цепочку, а не один камень: дыхания у соединённых камней общие.

Все белые камни в атари.

```text
 ---------------+
 . O X . . . X O|
 . X . . . . . .|
 . . . . . . . .|
 . . . X . . . .|
 . . X O X . . .|
 . . . . . . . .|
```

У пяти чёрных камней вверху справа одно дыхание.

```text
+-------------+
|. . . . O X X|
|. . . . O X .|
|. . . . . O X|
|. . . . . O X|
|. . . . . . O|
|O O . . . . .|
|X X a . . . .|
+-------------+
```

*Статьи: [Atari](https://senseis.xmp.net/?Atari).*

## 0.10 Двойное атари

Один ход ставит в атари две группы. Спасти можно только одну. Ищите такие точки там, где камни соперника стоят наискосок.

Самый простой случай. Нечётные ходы белых.

```text
 . . . . .
 . O X 1 .
 . . O X .
 . . . O .
 . . . . .
```

Белые сразу отнимают последнее лишнее дыхание у двух групп. Нечётные ходы белых.

```text
 . . . . . . . . .
 . . . X . . . . .
 . O O X . . . . .
 . O X . X X X . .
 . O X 1 . O X . .
 . . O X X X O O .
 . . O O O O . . .
 . . . . . . . . .
```

**Задачи:** [Beginner Exercise 21](https://senseis.xmp.net/?BeginnerExercise21), [Beginner Exercise 116](https://senseis.xmp.net/?BeginnerExercise116), [Beginner Exercise 137](https://senseis.xmp.net/?BeginnerExercise137), [Beginner Exercise 186](https://senseis.xmp.net/?BeginnerExercise186), [Beginner Exercise 224](https://senseis.xmp.net/?BeginnerExercise224), [Kyu Exercise 6](https://senseis.xmp.net/?KyuExercise6), [Kyu Exercise 100](https://senseis.xmp.net/?KyuExercise100), [Kyu Exercise 116](https://senseis.xmp.net/?KyuExercise116), [Gokyo Shumyo, Section 1, Problem 57](https://senseis.xmp.net/?GokyoShumyoSection1Problem57), [Gokyo Shumyo, Section 6, Problem 18](https://senseis.xmp.net/?GokyoShumyoSection6Problem18).

*Статьи: [DoubleAtari](https://senseis.xmp.net/?DoubleAtari).*

## 0.12 Прижать к краю

У края меньше дыханий и меньше места. Если группа хочет выйти по первой линии, часто достаточно просто закрыть ей дорогу.

У чёрных один глаз.

```text
+------------- 
|. O . X . . .
|X X X X O O .
|. O O O O . .
|. . . . . . .
|. O . . . . .
|. . . . . . .
```

Обе попытки выйти закрыты. Нечётные ходы чёрных.

```text
+------------- 
|. O . X 1 2 .
|X X X X O O .
|3 O O O O . .
|4 . . . . . .
|. O . . . . .
|. . . . . . .
```

*Статьи: [PreventingEscapeOnTheFirstLine](https://senseis.xmp.net/?PreventingEscapeOnTheFirstLine).*

## 0.13 Зачем нужны два глаза

В каждом глазу у чёрных есть дыхание. Белые не могут поставить камень ни в один: там он сразу остаётся без дыханий. Закрыть оба глаза одним ходом нельзя, поэтому группа жива навсегда.

Два отдельных глаза в углу.

```text
+--------- 
|. X X O .
|X . X O .
|X X O O .
|O O . . .
|. . O . .
|. . . . .
```

*Статьи: [TwoEyes](https://senseis.xmp.net/?TwoEyes).*

## 0.15 Начать с центра

На 9×9 центр близко ко всем углам. Первый камень там помогает любому бою и подходит новичку. Белые часто отвечают в b, через один пункт. Дальше чёрные занимают другую сторону, а не гонятся за этим камнем.

Чёрные в центре, буквами отмечены ответы белых. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . . b . . . .|
|. . . . a . . . .|
|. . . a 1 a . . .|
|. . . . a . . . .|
|. . . . . . . . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

**Осторожно.** Камень в центре сам территорию не делает. Белые прилипли наверху, и сразу начался бой. Нечётные ходы белых.

```text
+-----------------+
|. . . . . 7 . . .|
|. . . 6 O 2 5 . .|
|. . 8 1 X 3 . . .|
|. . . . 4 . . . .|
|. . . . X . . . .|
|. . . . . . . . .|
|. . . . O . . . .|
|. . . . X . . . .|
|. . . . . . . . .|
+-----------------+
```

*Статьи: [9x9TengenOpenings](https://senseis.xmp.net/?9x9TengenOpenings).*

# Ближний бой, 25–18 кю

## 1.01 Лестница

Каждый ход атакующего снова ставит атари, а у беглеца появляется только два дыхания. Лестница идёт до края или до камня на пути. Сначала прочитайте её, потом начинайте.

Белым не стоило убегать. Нечётные ходы чёрных.

```text
+--------------- 
|. 9 . . . . . .
|. 8 5 . . . . .
|7 6 4 1 . . . .
|. 3 2 O X . . .
|. . X X O O O .
|. . . O . . . .
|. . . O . O . .
|. . . . . . . .
```

Лестница может пройти через всю доску. Нечётные ходы чёрных.

```text
|. . . . . . .
|. . . . 9 . .
|. . . 5 8 A .
|. . 1 4 6 7 .
|. X O 2 3 . .
|. . X X . . .
|. . . . . . .
|. . . . . . .
+------------- 
```

**Осторожно.** Белый камень на пути. Беглец соединяется с ним, и лестница не работает. Нечётные ходы белых.

```text
 -----------+
 . . . . . .|
 . . X X . .|
 . 2 1 O X .|
 . 5 3 X . X|
 . O 4 . . .|
 . . . . . .|
```

**Задачи:** [Ladder exercise 1](https://senseis.xmp.net/?Ladderexercise1), [Ladder Exercise 2](https://senseis.xmp.net/?LadderExercise2), [Ladder Exercise 11](https://senseis.xmp.net/?LadderExercise11), [Ladder Exercise 12](https://senseis.xmp.net/?LadderExercise12), [Ladder Exercise 15](https://senseis.xmp.net/?LadderExercise15).

*Статьи: [Ladder](https://senseis.xmp.net/?Ladder), [LadderBreaker](https://senseis.xmp.net/?LadderBreaker).*

## 1.02 Ломатель лестницы

Камень на пути лестницы меняет исход. Он может соединиться с беглецом или поставить атари догоняющему. Проверяйте путь шириной в несколько линий, а не одну диагональ.

Пункты, где чужой камень может сломать лестницу.

```text
 -----------------+
 . . . . . . . . .|
 . . . . a X X . .|
 . . . a . . O X .|
 . . a . . . X . X|
 . a . . . . a . .|
 . . . . . a . . .|
 . . . . . . . . .|
```

Беглец дошёл до своего камня. Нечётные ходы белых.

```text
 -----------+
 . . . . . .|
 . . X X . .|
 . 2 1 O X .|
 . 5 3 X . X|
 . O 4 . . .|
 . . . . . .|
```

**Задачи:** [Ladder exercise 1](https://senseis.xmp.net/?Ladderexercise1), [Ladder Exercise 2](https://senseis.xmp.net/?LadderExercise2), [Ladder Exercise 11](https://senseis.xmp.net/?LadderExercise11), [Ladder Exercise 12](https://senseis.xmp.net/?LadderExercise12), [Ladder Exercise 15](https://senseis.xmp.net/?LadderExercise15).

*Статьи: [LadderBreaker](https://senseis.xmp.net/?LadderBreaker).*

## 1.03 Сеть

Не ставьте атари, а встаньте на шаг дальше и закройте все выходы. На любой побег ответ уже готов.

Основная сеть: на a есть b, на c есть d. Нечётные ходы чёрных.

```text
+------------- 
|. . . . . . .
|. . O . . . .
|O . O X X . .
|. O X O a b .
|. X X c 1 . .
|. . . d . . .
|. . . . . . .
```

Два камня в сети. Нечётные ходы белых.

```text
+--------------- 
|. . . X . . . .
|. . . . X O . .
|. . X X O O . .
|. . X O X a b .
|. . . O X c d .
|. . . O . 1 . .
|. . . . . . . .
```

Сначала атари, потом сеть. Нечётные ходы белых.

```text
+------------- 
|. . X . . . .
|. X . X . . .
|. X X O O O .
|. O O X 2 . .
|. . . 1 X . .
|. O . O . 3 .
|. . . . . . .
```

**Осторожно.** Против трёх камней обычной сети мало. Пункт a решает, сработает ли приём. Нечётные ходы белых.

```text
+--------------- 
|. . . . . . . .
|. . . X . . . .
|. X X O O O O .
|. . O X X X a .
|. . O . . . 1 .
|. . . . . . . .
```

**Задачи:** [Beginner Exercise 11](https://senseis.xmp.net/?BeginnerExercise11), [Beginner Exercise 217](https://senseis.xmp.net/?BeginnerExercise217), [Beginner Exercise 297](https://senseis.xmp.net/?BeginnerExercise297), [Kyu Exercise 75](https://senseis.xmp.net/?KyuExercise75), [Gokyo Shumyo, Section 1, Problem 48](https://senseis.xmp.net/?GokyoShumyoSection1Problem48), [Gokyo Shumyo, Section 1, Problem 95](https://senseis.xmp.net/?GokyoShumyoSection1Problem95).

*Статьи: [Net](https://senseis.xmp.net/?Net).*

## 1.04 Обратный захват

Дайте снять один камень. После этого у снявшей группы останется одно дыхание, и вы заберёте её целиком.

Два чёрных камня уже пойманы.

```text
 . . . . . . .
 . X O O O . .
 . X O X X O .
 . . X O . O .
 . . X X O O .
 . . X . X X .
 . . . . . . .
```

Чёрные снимают один камень. Нечётные ходы чёрных.

```text
 . . . . . . .
 . X O O O . .
 . X O X X O .
 . . X O 1 O .
 . . X X O O .
 . . X . X X .
 . . . . . . .
```

И теряют три. Нечётные ходы белых.

```text
 . . . . . . .
 . X O O O . .
 . X O X X O .
 . . X 1 X O .
 . . X X O O .
 . . X . X X .
 . . . . . . .
```

**Осторожно.** Приём можно создать самому: белые жертвуют камень первыми. Нечётные ходы белых.

```text
 . . . . . . .
 . X O O O . .
 . X O X X O .
 . . X 1 . O .
 . . X X O O .
 . . X . X X .
 . . . . . . .
```

**Задачи:** [Snapback Problem 3](https://senseis.xmp.net/?SnapbackProblem3), [Snapback Problem 4](https://senseis.xmp.net/?SnapbackProblem4), [Snapback Problem 5](https://senseis.xmp.net/?SnapbackProblem5), [Snapback Problem 6](https://senseis.xmp.net/?SnapbackProblem6), [Snapback Problem 7](https://senseis.xmp.net/?SnapbackProblem7), [Snapback Problem 8](https://senseis.xmp.net/?SnapbackProblem8), [Snapback Problem 11](https://senseis.xmp.net/?SnapbackProblem11), [Snapback Problem 12](https://senseis.xmp.net/?SnapbackProblem12), [Snapback Problem 13](https://senseis.xmp.net/?SnapbackProblem13), [Snapback Problem 16](https://senseis.xmp.net/?SnapbackProblem16).

*Статьи: [Snapback](https://senseis.xmp.net/?Snapback).*

## 1.05 Нельзя соединиться

Группа в атари может соединиться, но и после этого у неё останется одно дыхание. Соединение только увеличит потерю.

Если чёрные соединятся в a, белые снимут всё ходом b. Нечётные ходы белых.

```text
 . . . . . . . .
 . X . O . . . .
 . X . . O O O .
 . X O O X X O .
 . X O X a X O .
 . X X b X 1 O .
 --------------- 
```

Два вброса отнимают дыхания. Нечётные ходы белых.

```text
|. . . . . . . .
|. 6 . . . . . .
|. . X X . . . .
|. X O . X . . .
|4 X O . . . . .
|3 X O . X X . .
|X O O . O . X .
|1 X X O . O X .
|2 7 O 5 . . . .
+--------------- 
```

**Задачи:** [Ladder Exercise 2](https://senseis.xmp.net/?LadderExercise2), [Beginner Exercise 19](https://senseis.xmp.net/?BeginnerExercise19), [Beginner Exercise 21](https://senseis.xmp.net/?BeginnerExercise21), [Beginner Exercise 65](https://senseis.xmp.net/?BeginnerExercise65), [Beginner Exercise 81](https://senseis.xmp.net/?BeginnerExercise81), [Beginner Exercise 87](https://senseis.xmp.net/?BeginnerExercise87), [Beginner Exercise 90](https://senseis.xmp.net/?BeginnerExercise90), [Beginner Exercise 100](https://senseis.xmp.net/?BeginnerExercise100), [Beginner Exercise 151](https://senseis.xmp.net/?BeginnerExercise151), [Beginner Exercise 152](https://senseis.xmp.net/?BeginnerExercise152).

*Статьи: [Oiotoshi](https://senseis.xmp.net/?Oiotoshi).*

## 1.07 Захватить или убить

Захват отнимает дыхания, убийство отнимает глаза. Если вашим камням ничего не грозит, отнимайте глаза: снимать камни с доски сразу не нужно.

Чёрные мертвы, хотя ни один камень не в атари.

```text
+------------- 
|. O . X . . .
|X X X X O O .
|. O O O O . .
|. . . . . . .
|. O . . . . .
|. . . . . . .
```

**Задачи:** [Beginner Exercise 1](https://senseis.xmp.net/?BeginnerExercise1), [Beginner Exercise 2](https://senseis.xmp.net/?BeginnerExercise2), [Beginner Exercise 3](https://senseis.xmp.net/?BeginnerExercise3), [Beginner Exercise 4](https://senseis.xmp.net/?BeginnerExercise4), [Beginner Exercise 5](https://senseis.xmp.net/?BeginnerExercise5), [Beginner Exercise 7](https://senseis.xmp.net/?BeginnerExercise7), [Beginner Exercise 8](https://senseis.xmp.net/?BeginnerExercise8), [Beginner Exercise 9](https://senseis.xmp.net/?BeginnerExercise9), [Beginner Exercise 10](https://senseis.xmp.net/?BeginnerExercise10), [Beginner Exercise 11](https://senseis.xmp.net/?BeginnerExercise11).

*Статьи: [PreventingEscapeOnTheFirstLine](https://senseis.xmp.net/?PreventingEscapeOnTheFirstLine).*

## 1.08 Прочное и висячее соединение

Оба хода защищают разрез. Прочное соединение надёжнее, висячее даёт форму и место для глаза. Цена висячего: соперник может форсировать ответ внутрь.

Прочно, но получился пустой треугольник. Нечётные ходы чёрных.

```text
+----------- 
|. . . . . .
|. . O O a .
|. O . O X .
|. O O X 1 .
|. . X X . .
|. . . . . .
```

Висячее соединение, разрез в a закрыт. Нечётные ходы чёрных.

```text
+------------- 
|. . . . . . .
|. . O O . . .
|. O . O X . .
|. O O X a 1 .
|. . X X . . .
|. . . . . . .
```

**Осторожно.** Плата за висячее: у белых появился форсирующий ход a. Нечётные ходы белых.

```text
+--------------- 
|. . . . . . . .
|. . O O 1 2 . .
|. O . O X . a .
|. O O X . X . .
|. . X X . . . .
|. . . . . . . .
```

*Статьи: [HangingConnection](https://senseis.xmp.net/?HangingConnection).*

## 1.09 Тигриная пасть и бамбук

Белый камень, поставленный в тигриную пасть, сразу оказывается в атари. Бамбук нельзя разрезать одним ходом: на любую сторону есть ответ на другой.

Тигриная пасть.

```text
 . . . . .
 . X . X .
 . . X . .
 . . . . .
```

Бамбук.

```text
 . . . . .
 . X . X .
 . X . X .
 . . . . .
```

*Статьи: [TigersMouth](https://senseis.xmp.net/?TigersMouth), [BambooJoint](https://senseis.xmp.net/?BambooJoint).*

## 1.10 Пустой треугольник

Три камня углом имеют 7 дыханий, три в ряд — 8. Третий камень почти ничего не добавил: два камня по диагонали уже связаны.

Слева пустой треугольник, справа нет: пункт занят.

```text
 . . . . . . . .
 . X X . . O O .
 . X a . . O X .
 . . . . . . . .
```

Сверху пустой треугольник, снизу прямой ряд.

```text
 . . . . .
 . X X . .
 . X . . .
 . . . . .
 . . . . .
 . . . . .
 . X X X .
 . . . . .
```

Два камня по диагонали делают почти ту же работу.

```text
 . . . .
 . X . .
 . . X .
 . . . .
 . . . .
 . X X .
 . . X .
 . . . .
```

*Статьи: [TheEmptyTriangleIsBad](https://senseis.xmp.net/?TheEmptyTriangleIsBad).*

## 1.13 Настоящий и ложный глаз

Глаз ложный, если камни вокруг него можно поставить в атари и заставить закрыть пункт. В центре соперник портит глаз двумя диагоналями, у края и в углу хватает одной.

a — ложный глаз: белые закроют b и c, и придётся соединиться в a.

```text
 . . . . . . .
 . O c O O . .
 . b X X O . .
 . O X a X O .
 . O O X X O .
 . O X . X O .
 . O X X X O .
 . . O O O . .
 . . . . . . .
```

У края хватило одной диагонали.

```text
 . . . .|
 . . X X|
 . . X .|
 . O O X|
 . . . X|
 . . . .|
```

В углу тоже.

```text
 -------+
 . . X .|
 . O O X|
 . . . X|
 . . . .|
```

**Задачи:** [Beginner Exercise 4](https://senseis.xmp.net/?BeginnerExercise4), [Beginner Exercise 7](https://senseis.xmp.net/?BeginnerExercise7), [Beginner Exercise 11](https://senseis.xmp.net/?BeginnerExercise11), [Beginner Exercise 12](https://senseis.xmp.net/?BeginnerExercise12), [Beginner Exercise 25](https://senseis.xmp.net/?BeginnerExercise25), [Beginner Exercise 28](https://senseis.xmp.net/?BeginnerExercise28), [Beginner Exercise 34](https://senseis.xmp.net/?BeginnerExercise34), [Beginner Exercise 36](https://senseis.xmp.net/?BeginnerExercise36), [Beginner Exercise 37](https://senseis.xmp.net/?BeginnerExercise37), [Beginner Exercise 38](https://senseis.xmp.net/?BeginnerExercise38).

*Статьи: [FalseEye](https://senseis.xmp.net/?FalseEye).*

## 1.15 Три пункта: прямая и изогнутая тройка

Судьбу трёх пунктов решает средний. Чёрные играют туда и убивают, белые играют туда же и живут. Ход в крайний пункт не помогает никому.

Ход в середину убивает. Нечётные ходы чёрных.

```text
 . . . . . . . . .
 . X X X X X X X .
 . X O O O O O X .
 . X O . 1 . O X .
 . X O O O O O X .
 . X X X X X X X .
 . . . . . . . . .
```

У изогнутой тройки середина в углу фигуры.

```text
+-----------+
|. . . . . .|
|. X X X X .|
|. X O . X .|
|. X . X X .|
|. X X X . .|
|. . . . . .|
+-----------+
```

**Задачи:** [Beginner Exercise 1](https://senseis.xmp.net/?BeginnerExercise1), [Beginner Exercise 2](https://senseis.xmp.net/?BeginnerExercise2), [Beginner Exercise 5](https://senseis.xmp.net/?BeginnerExercise5), [Beginner Exercise 8](https://senseis.xmp.net/?BeginnerExercise8), [Beginner Exercise 9](https://senseis.xmp.net/?BeginnerExercise9), [Beginner Exercise 15](https://senseis.xmp.net/?BeginnerExercise15), [Beginner Exercise 18](https://senseis.xmp.net/?BeginnerExercise18), [Beginner Exercise 57](https://senseis.xmp.net/?BeginnerExercise57), [Beginner Exercise 71](https://senseis.xmp.net/?BeginnerExercise71), [Beginner Exercise 116](https://senseis.xmp.net/?BeginnerExercise116).

*Статьи: [Nakade](https://senseis.xmp.net/?Nakade).*

## 1.16 Четыре пункта: пять фигур

Четыре в ряд живы: на ход a есть b. Пирамиду решает ход в центр. Квадрат мёртв даже при вашем ходе. Изогнутая четвёрка и зигзаг живы, если они не в углу.

Прямая четвёрка: a и b равноценны.

```text
+------------- 
|. a b . X O .
|X X X X X O .
|O O O O O O .
|. . . . . . .
```

Пирамида: всё решает a.

```text
 . . . . . . . . .
 . X X X X X X X .
 . X O O O O O X .
 . X O . a . O X .
 . X O O . O O X .
 . X X O O O X X .
 . . . X X X . . .
 . . . . . . . . .
```

*Статьи: [StraightFour](https://senseis.xmp.net/?StraightFour), [PyramidFour](https://senseis.xmp.net/?PyramidFour).*

## 1.19 Касание на 9×9

На маленькой доске камни касаются друг друга уже к шестому ходу. Не отвечайте в другом месте. Ханэ огибает камень и ослабляет его. Перед ним проверьте, где вас могут разрезать.

Обе стороны заняли свои места. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . . . . . . .|
|. . . 2 . . X . .|
|. . . . . . . . .|
|. . . . . . . . .|
|. . O . . 1 . . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

Чёрные коснулись, белые отвечают ханэ. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . . . . . . .|
|. . . O . . X . .|
|. . . . . . . . .|
|. . 1 2 . . . . .|
|. . O . . X . . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

**Осторожно.** Другой ответ: отойти на шаг наискосок. Он гибкий, но прямого соединения пока нет. Нечётные ходы чёрных.

```text
|. . . . . . . . .|
|. . . . c . . . .|
|. . . b 1 O . . .|
|. . . a 2 . . . .|
|. . . . . . . . .|
+-----------------+
```

*Статьи: [TheArtOf9x9Go/game1](https://senseis.xmp.net/?TheArtOf9x9Go/game1), [9x9Strategy](https://senseis.xmp.net/?9x9Strategy).*

## 1.20 Сначала напасть, потом чинить

Лучший ход на 9×9 делает два дела. Найдите самый слабый чужой камень и нападите так, чтобы закрыть и свою слабость. Просто защищаться дорого: свободных ходов мало.

Белые нападают и чинят форму. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . . . . . . .|
|. . 1 O . . X . .|
|. . X O . . . . .|
|. . X O . . . . .|
|. . O . 2 X . . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

Ход в a терпит, поэтому белые снова нападают. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . 1 a . . . .|
|. . X O . . X . .|
|. . X O . . . . .|
|. . X O . 2 . . .|
|. . O . O X . . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

*Статьи: [TheArtOf9x9Go/game1](https://senseis.xmp.net/?TheArtOf9x9Go/game1).*

## 1.21 Запереть в маленькой зоне

Убивать не обязательно. Закройте дорогу в центр и дайте сопернику жить в тесноте. Вы получите внешнюю стену, а он несколько очков.

Чёрные не дают соединиться со стеной. Нечётные ходы белых.

```text
+-----------------+
|. . . . . . . . .|
|. . . X . . . . .|
|. . 1 O X . . . .|
|. . O X . . . . .|
|. . O X . X . . .|
|. . O 2 . . . . .|
|. . . . . 4 3 . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

И закрывают выход вверх. Нечётные ходы белых.

```text
+-----------------+
|. . . . . . . . .|
|. . . X . . . . .|
|. . 1 O X . . . .|
|. . O X . . . b .|
|. . O X . X 6 . .|
|. . O 2 . a 5 . .|
|. . . . . 4 3 . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

Спокойный ход: пусть живёт внутри. Нечётные ходы белых.

```text
+-----------------+
|. . . . . . . . .|
|. . . X . . . . .|
|. . O O X . . . .|
|. . O X . . . . .|
|. . O X . X X . .|
|. . O X . . O . .|
|. . . . 2 X O . .|
|. . . . . 1 . . .|
|. . . . . . . . .|
+-----------------+
```

*Статьи: [TheArtOf9x9Go/game4](https://senseis.xmp.net/?TheArtOf9x9Go/game4).*

## 1.22 Разделить на две слабые группы

Одну группу соперник спасёт. Две сразу спасти трудно: каждый ваш ход помогает против обеих. Не добивайте первую, пока вторая тоже слаба.

Белые не дают верху и низу соединиться. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . X . . . . .|
|. . X O . . X . .|
|. . X O . . . . .|
|. . X O . O 2 . .|
|. . O . O X 1 . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

Доска разрезана на две части. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . X . . . . .|
|. . X O . . X . .|
|. . X O . . . 2 .|
|. . X O . O O 1 .|
|. . O . O X X . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

*Статьи: [TheArtOf9x9Go/game1](https://senseis.xmp.net/?TheArtOf9x9Go/game1).*

## 1.24 Не давать атари без цели

Атари заставляет соперника вытянуться и стать сильнее. Ещё оно закрывает ваши же будущие ходы. Перед атари ответьте: что я получу после его ответа?

Перекрёстный разрез: здесь особенно тянет поставить атари. Нечётные ходы чёрных.

```text
 . . . .
 . O 1 .
 . X O .
 . . . .
```

*Статьи: [Crosscut](https://senseis.xmp.net/?Crosscut).*

# Жизнь группы, 18–14 кю

## 2.01 Громоздкая пятёрка и крест

У каждой фигуры один жизненный пункт: он касается сразу трёх или четырёх других. Первым туда ходит тот, кто решает судьбу группы.

Крест: пункт a.

```text
 . . . . . . . . .
 . . O O O O O . .
 . O O X X X O O .
 . O X X . X X O .
 . O X . a . X O .
 . O X X . X X O .
 . O O X X X O O .
 . . O O O O O . .
 . . . . . . . . .
```

Громоздкая пятёрка: после снятия чёрные снова играют в центр. Нечётные ходы чёрных.

```text
|. . . . . . . .
|. . X X X X X .
|. X O O O O X .
|. X O . O O X .
|. X O 1 . O X .
|. X O . O O X .
|. . X O O X . .
|. . X X X X . .
|. . . . . . . .
```

**Задачи:** [Beginner Exercise 2](https://senseis.xmp.net/?BeginnerExercise2), [Beginner Exercise 9](https://senseis.xmp.net/?BeginnerExercise9), [Beginner Exercise 18](https://senseis.xmp.net/?BeginnerExercise18), [Beginner Exercise 69](https://senseis.xmp.net/?BeginnerExercise69), [Beginner Exercise 73](https://senseis.xmp.net/?BeginnerExercise73), [Beginner Exercise 83](https://senseis.xmp.net/?BeginnerExercise83), [Beginner Exercise 111](https://senseis.xmp.net/?BeginnerExercise111), [Beginner Exercise 120](https://senseis.xmp.net/?BeginnerExercise120), [Beginner Exercise 127](https://senseis.xmp.net/?BeginnerExercise127), [Beginner Exercise 132](https://senseis.xmp.net/?BeginnerExercise132).

*Статьи: [CrossedFive](https://senseis.xmp.net/?CrossedFive), [BulkyFive](https://senseis.xmp.net/?BulkyFive).*

## 2.03 Ряд на второй линии: сторона

Шесть камней мертвы, восемь живы, семь решает очередь хода. Восьми хватает потому, что после двух ханэ остаётся четыре пункта в ряд.

Восемь камней живы.

```text
 ----------------------- 
 . . . . . . . . . . . .
 . X O O O O O O O O X .
 . X X X X X X X X X X .
 . . . . . . . . . . . .
```

Даже после двух ханэ остались два равноценных пункта. Нечётные ходы чёрных.

```text
 ----------------------- 
 . . 3 4 . . . . 2 1 . .
 . X O O O O O O O O X .
 . X X X X X X X X X X .
 . . . . . . . . . . . .
```

Семь: ходите первым.

```text
 --------------------- 
 . . . . . . . . . . .
 . X O O O O O O O X .
 . X X X X X X X X X .
 . . . . . . . . . . .
```

**Задачи:** [Beginner Exercise 11](https://senseis.xmp.net/?BeginnerExercise11), [Beginner Exercise 13](https://senseis.xmp.net/?BeginnerExercise13), [Beginner Exercise 28](https://senseis.xmp.net/?BeginnerExercise28), [Beginner Exercise 61](https://senseis.xmp.net/?BeginnerExercise61), [Gokyo Shumyo, Section 1, Problem 32](https://senseis.xmp.net/?GokyoShumyoSection1Problem32), [Gokyo Shumyo, Section 1, Problem 42](https://senseis.xmp.net/?GokyoShumyoSection1Problem42).

*Статьи: [SixDieButEightLive](https://senseis.xmp.net/?SixDieButEightLive).*

## 2.05 Группа L

Она мертва, даже если чёрные ходят первыми. Не тратьте ход ни на спасение, ни на добивание. Почти любая защита превращается в громоздкую пятёрку, и белые занимают её центр.

Исходная фигура.

```text
+----------- 
|. . . . . .
|. . X O O .
|. . X O . .
|. X X O . .
|. O O . O .
|. O . . . .
|. . . . . .
```

Попытка 1: белые прилипают изнутри. Нечётные ходы чёрных.

```text
+----------- 
|. . . . . .
|. 2 X O O .
|1 . X O . .
|. X X O . .
|. O O . O .
|. O . . . .
|. . . . . .
```

Попытка 2: белые занимают жизненный пункт. Нечётные ходы чёрных.

```text
+----------- 
|. 1 . . . .
|2 . X O O .
|. . X O . .
|. X X O . .
|. O O . O .
|. O . . . .
|. . . . . .
```

Попытка 3: остаётся один глаз. Нечётные ходы чёрных.

```text
+----------- 
|. 2 3 . . .
|1 6 X O O .
|5 . X O . .
|4 X X O . .
|a O O . O .
|. O . . . .
|. . . . . .
```

**Осторожно.** В гонке дыханий мёртвая L всё ещё опасна: такими ходами чёрные получают много дыханий. Нечётные ходы чёрных.

```text
+--------------- 
|. 2 . 3 . . . .
|1 . . X O . O .
|5 X X X O . . .
|4 O O O O . . .
|. . . . . . . .
|. O . . . . . .
|. . . . . . . .
```

**Задачи:** [Kyu Exercise 89](https://senseis.xmp.net/?KyuExercise89), [Kyu Exercise 90](https://senseis.xmp.net/?KyuExercise90), [Tsumego From Games 7](https://senseis.xmp.net/?TsumegoFromGames7), [Tsumego From Games 93](https://senseis.xmp.net/?TsumegoFromGames93), [TsumegoFromGames101](https://senseis.xmp.net/?TsumegoFromGames101), [Gokyo Shumyo, Section 1, Problem 6](https://senseis.xmp.net/?GokyoShumyoSection1Problem6), [Gokyo Shumyo, Section 1, Problem 38](https://senseis.xmp.net/?GokyoShumyoSection1Problem38), [Gokyo Shumyo, Section 1, Problem 71](https://senseis.xmp.net/?GokyoShumyoSection1Problem71), [Gokyo Shumyo, Section 1, Problem 79](https://senseis.xmp.net/?GokyoShumyoSection1Problem79), [Gokyo Shumyo, Section 1, Problem 80](https://senseis.xmp.net/?GokyoShumyoSection1Problem80).

*Статьи: [LGroup](https://senseis.xmp.net/?LGroup).*

## 2.06 Группа L с одной добавкой

Один камень на первой линии меняет всё: теперь решает очередь хода. Чёрные живут ходом в пункт 1-2. Белые убивают ханэ, после него остаётся обычная мёртвая L.

Добавка на короткой стороне.

```text
+------------- 
|. . . . . . .
|a . X X O . .
|. . X O . O .
|. X X O . . .
|. O O . O . .
|. . . . . . .
|. O . . . . .
|. . . . . . .
```

Чёрные живут. Нечётные ходы чёрных.

```text
+------------- 
|. 2 . . . . .
|1 3 X X O . .
|. . X O . O .
|. X X O . . .
|. O O . O . .
|. . . . . . .
|. O . . . . .
|. . . . . . .
```

Белые убивают снаружи. Нечётные ходы белых.

```text
+------------- 
|. . 2 1 . . .
|. 5 X X O . .
|4 . X O . O .
|3 X X O . . .
|. O O . O . .
|. . . . . . .
|. O . . . . .
|. . . . . . .
```

**Осторожно.** Белые убивают и изнутри. Но тогда a и b остаются чёрным, и слабая внешняя стена может подвести. Нечётные ходы белых.

```text
+--------------- 
|. 2 . b . . . .
|3 1 X X O . d .
|. . X O . O . .
|a X X O . . . .
|. O O . O . . .
|. . . . . . . .
|. O . . . . . .
|. c . . . . . .
|. . . . . . . .
```

**Задачи:** [Kyu Exercise 49](https://senseis.xmp.net/?KyuExercise49), [TsumegoFromGames101](https://senseis.xmp.net/?TsumegoFromGames101), [Gokyo Shumyo, Section 2, Problem 1](https://senseis.xmp.net/?GokyoShumyoSection2Problem1), [Gokyo Shumyo, Section 2, Problem 5](https://senseis.xmp.net/?GokyoShumyoSection2Problem5), [Xuanxuan Qijing Problem 246](https://senseis.xmp.net/?XuanxuanQijingProblem246).

*Статьи: [L1Group](https://senseis.xmp.net/?L1Group).*

## 2.08 Изогнутая четвёрка в углу

В углу эта четвёрка перестаёт быть живой. Чёрные ходят внутрь, белые отвечают атари, и начинается ко. Его начинают чёрные, когда уже сняли чужие ко-угрозы. Поэтому группу считают мёртвой. По японским правилам это записано прямо, при счёте по площади её можно доиграть.

Белая группа: сгиб стоит на пункте 1-1.

```text
+----------- 
|. . O X . .
|. O O X . .
|. O X . X .
|O O X . . .
|X X . . . .
|. . X . . .
|. . . . . .
```

Чёрные начинают ко. Нечётные ходы чёрных.

```text
+----------- 
|2 3 O . . .
|1 O O X . .
|a O X . X .
|O O X . . .
|X X . . . .
|. . X . . .
|. . . . . .
```

До такой фигуры часто сводится борьба в углу.

```text
+----------- 
|. X . O . .
|X O O O X .
|. O . X X .
|O O X . . .
|. X X . . .
|. . . . . .
```

**Осторожно.** Чёрные закрыли внешние дыхания, но ещё не начали: сначала убирают ко-угрозы белых. Неустранимая угроза меняет ответ.

```text
+------------- 
|X . O X . . .
|X O O X X . .
|X . O X . X .
|O O O X X . .
|X X X . X . .
|. . . X . . .
|. X . . . . .
|. . . . . . .
```

**Задачи:** [Beginner Exercise 5](https://senseis.xmp.net/?BeginnerExercise5), [Kyu Exercise 2](https://senseis.xmp.net/?KyuExercise2), [Kyu Exercise 24](https://senseis.xmp.net/?KyuExercise24), [Tsumego From Games 52](https://senseis.xmp.net/?TsumegoFromGames52), [TsumegoFromGames101](https://senseis.xmp.net/?TsumegoFromGames101), [Endgame Problem 3](https://senseis.xmp.net/?EndgameProblem3), [Gokyo Seimyo Volume 3 Problem 88](https://senseis.xmp.net/?GokyoSeimyoVolume3Problem88), [Gokyo Shumyo, Section 1, Problem 1](https://senseis.xmp.net/?GokyoShumyoSection1Problem1), [Gokyo Shumyo, Section 1, Problem 3](https://senseis.xmp.net/?GokyoShumyoSection1Problem3), [Gokyo Shumyo, Section 1, Problem 6](https://senseis.xmp.net/?GokyoShumyoSection1Problem6).

*Статьи: [BentFourInTheCorner](https://senseis.xmp.net/?BentFourInTheCorner), [BentFourInTheCornerIsDead](https://senseis.xmp.net/?BentFourInTheCornerIsDead).*

## 2.09 Сэки

У двух групп остались два общих дыхания. Кто сыграет туда первым, сам попадёт в атари. Поэтому не играет никто, и обе группы живы.

a и b не выгодны никому.

```text
+----------------- 
|X a O X . . . . .
|X b O X . . . . .
|X X O X . . . X .
|O O X X . . . . .
|. . O O X X . . .
|. O . . O . . . .
|. . . O . . . . .
|. . . . . . . . .
```

Сэки, где у каждой группы есть по глазу.

```text
+--------------- 
|. X a O . O X .
|X X X O O O X .
|O O O X X X X .
|. . O O O . . .
|. . . . . . . .
|. . . . . . . .
|. . O . . . . .
|. . . . . . . .
```

**Осторожно.** Чёрные сыграли сами и потеряли пять камней. Нечётные ходы чёрных.

```text
+----------------- 
|X 2 O X . . . . .
|X 1 O X . . . . .
|X X O X . . . X .
|O O X X . . . . .
|. . O O X X . . .
|. O . . O . . . .
|. . . O . . . . .
|. . . . . . . . .
```

**Задачи:** [Beginner Exercise 9](https://senseis.xmp.net/?BeginnerExercise9), [Beginner Exercise 10](https://senseis.xmp.net/?BeginnerExercise10), [Beginner Exercise 11](https://senseis.xmp.net/?BeginnerExercise11), [Beginner Exercise 13](https://senseis.xmp.net/?BeginnerExercise13), [Beginner Exercise 15](https://senseis.xmp.net/?BeginnerExercise15), [Beginner Exercise 30](https://senseis.xmp.net/?BeginnerExercise30), [Beginner Exercise 45](https://senseis.xmp.net/?BeginnerExercise45), [Beginner Exercise 56](https://senseis.xmp.net/?BeginnerExercise56), [Beginner Exercise 57](https://senseis.xmp.net/?BeginnerExercise57), [Beginner Exercise 71](https://senseis.xmp.net/?BeginnerExercise71).

*Статьи: [Seki](https://senseis.xmp.net/?Seki).*

## 2.10 Ханэ, которое убивает

Сначала уменьшите место снаружи, потом ходите внутрь. Ханэ по первой линии отнимает пункт и часто не даёт времени на ответ.

Пять камней у угла: решает очередь хода.

```text
+--------------- 
|. . . . . . . .
|O O O O O X . .
|X X X X X X X .
|. . . . . O . .
|. . . . . . . .
```

Чёрные ходят с двух сторон. Нечётные ходы чёрных.

```text
+--------------- 
|. 3 . 2 1 4 5 .
|O O O O O X . .
|X X X X X X X .
|. . . . . O . .
|. . . . . . . .
```

При своём ходе белые живут. Нечётные ходы белых.

```text
+--------------- 
|. b a . 1 . . .
|O O O O O X . .
|X X X X X X X .
|. . . . . O . .
|. . . . . . . .
```

**Задачи:** [Beginner Exercise 17](https://senseis.xmp.net/?BeginnerExercise17), [Beginner Exercise 21](https://senseis.xmp.net/?BeginnerExercise21), [Beginner Exercise 22](https://senseis.xmp.net/?BeginnerExercise22), [Beginner Exercise 29](https://senseis.xmp.net/?BeginnerExercise29), [Beginner Exercise 45](https://senseis.xmp.net/?BeginnerExercise45), [Beginner Exercise 51](https://senseis.xmp.net/?BeginnerExercise51), [Beginner Exercise 52](https://senseis.xmp.net/?BeginnerExercise52), [Beginner Exercise 56](https://senseis.xmp.net/?BeginnerExercise56), [Beginner Exercise 57](https://senseis.xmp.net/?BeginnerExercise57), [Beginner Exercise 78](https://senseis.xmp.net/?BeginnerExercise78).

*Статьи: [Unsettled](https://senseis.xmp.net/?Unsettled).*

## 2.12 Вброс и ложный глаз

Пожертвуйте камень туда, где соперник собирался сделать глаз. Он снимет камень, но глаз станет ложным.

Чёрные отнимают глаз вбросом. Нечётные ходы чёрных.

```text
 ------------- 
 . X O 2 O X .
 . X O 1 O X .
 . X 3 O X X .
 . . . O . . .
 . X . O X . .
 . . O . X . .
 . . O . . . .
 . . . . . . .
```

Жадный ход белых 1. После ответа 2 глаз ложный. Нечётные ходы белых.

```text
+----------------- 
|. . O a 2 1 . . .
|O O O O O X . X .
|. . . . X X . . .
|. X X X . . X . .
|. . . . . . . . .
```

**Задачи:** [Beginner Exercise 2](https://senseis.xmp.net/?BeginnerExercise2), [Beginner Exercise 4](https://senseis.xmp.net/?BeginnerExercise4), [Beginner Exercise 11](https://senseis.xmp.net/?BeginnerExercise11), [Beginner Exercise 12](https://senseis.xmp.net/?BeginnerExercise12), [Beginner Exercise 13](https://senseis.xmp.net/?BeginnerExercise13), [Beginner Exercise 17](https://senseis.xmp.net/?BeginnerExercise17), [Beginner Exercise 19](https://senseis.xmp.net/?BeginnerExercise19), [Beginner Exercise 20](https://senseis.xmp.net/?BeginnerExercise20), [Beginner Exercise 25](https://senseis.xmp.net/?BeginnerExercise25), [Beginner Exercise 34](https://senseis.xmp.net/?BeginnerExercise34).

*Статьи: [ThrowIn](https://senseis.xmp.net/?ThrowIn).*

## 2.13 Нехватка дыханий внутри группы

Хороший по форме ход может быть невозможен, если после него группа попадёт в атари. Поэтому внешние дыхания важны и для жизни.

Чёрные хотят сыграть a, но сами окажутся в атари.

```text
+----------------- 
|. . X . X . X O .
|. O X O O a X O .
|. O O X X X X O .
|. . . O O O O O .
|. . . . . . . . .
```

Одно лишнее дыхание, и ход возможен. Нечётные ходы чёрных.

```text
+----------------- 
|. . X . X . X O .
|. O X O O 1 X O .
|. O O X X X X O .
|. . . O O O . O .
|. . . . . . . . .
```

**Задачи:** [Beginner Exercise 2](https://senseis.xmp.net/?BeginnerExercise2), [Beginner Exercise 4](https://senseis.xmp.net/?BeginnerExercise4), [Beginner Exercise 14](https://senseis.xmp.net/?BeginnerExercise14), [Beginner Exercise 20](https://senseis.xmp.net/?BeginnerExercise20), [Beginner Exercise 28](https://senseis.xmp.net/?BeginnerExercise28), [Beginner Exercise 37](https://senseis.xmp.net/?BeginnerExercise37), [Beginner Exercise 41](https://senseis.xmp.net/?BeginnerExercise41), [Beginner Exercise 44](https://senseis.xmp.net/?BeginnerExercise44), [Beginner Exercise 45](https://senseis.xmp.net/?BeginnerExercise45), [Beginner Exercise 48](https://senseis.xmp.net/?BeginnerExercise48).

*Статьи: [ShortageOfLiberties](https://senseis.xmp.net/?ShortageOfLiberties).*

## 2.15 Жива ли группа без моего ответа

Спросите: что сделает соперник, если я уйду? Живой группе ответ не нужен, мёртвой уже не поможет. Ход нужен только нерешённой. Следите за чужими камнями рядом: один спуск белых может сделать живую группу нерешённой.

Нерешённая группа.

```text
+--------------- 
|. . . . . . . .
|O O O O O X . .
|X X X X X X X .
|. . . . . O . .
|. . . . . . . .
```

L с двумя добавками жива, но на ханэ нужно ответить точно. Нечётные ходы белых.

```text
+----------- 
|. . . . . .
|2 . X X O .
|. . X O O .
|. X X O . .
|1 X O . O .
|. O O . . .
|. . . . . .
```

На ханэ с другой стороны ответ другой. Нечётные ходы белых.

```text
+----------- 
|. . . 1 . .
|. 2 X X O .
|. . X O O .
|. X X O . .
|. X O . O .
|. O O . . .
|. . . . . .
```

**Осторожно.** Ответ в неверный пункт превращает живую группу в сэки или ко. Нечётные ходы белых.

```text
+----------- 
|. 7 . 6 . .
|5 2 X X O .
|3 . X O O .
|4 X X O . .
|1 X O . O .
|. O O . . .
|. . . . . .
```

**Задачи:** [Beginner Exercise 1](https://senseis.xmp.net/?BeginnerExercise1), [Beginner Exercise 2](https://senseis.xmp.net/?BeginnerExercise2), [Beginner Exercise 3](https://senseis.xmp.net/?BeginnerExercise3), [Beginner Exercise 4](https://senseis.xmp.net/?BeginnerExercise4), [Beginner Exercise 5](https://senseis.xmp.net/?BeginnerExercise5), [Beginner Exercise 7](https://senseis.xmp.net/?BeginnerExercise7), [Beginner Exercise 8](https://senseis.xmp.net/?BeginnerExercise8), [Beginner Exercise 9](https://senseis.xmp.net/?BeginnerExercise9), [Beginner Exercise 10](https://senseis.xmp.net/?BeginnerExercise10), [Beginner Exercise 11](https://senseis.xmp.net/?BeginnerExercise11).

*Статьи: [Unsettled](https://senseis.xmp.net/?Unsettled), [L2Group](https://senseis.xmp.net/?L2Group).*

## 2.16 Счёт дыханий

Посчитайте дыхания обеих групп. При равенстве выигрывает тот, кто ходит первым. Если у соперника на одно больше, ваш первый ход уже не спасёт.

По пять дыханий: победит тот, кто ходит первым.

```text
 --------------- 
 . O . X O . X .
 . O . X O . X .
 . O . X O . X .
 . O . X O . X .
 . O . X O . X .
 . . O O X X . .
 . . . . . . . .
```

**Задачи:** [Capturing Race Exercise 1](https://senseis.xmp.net/?CapturingRaceExercise1), [Capturing Race Exercise 2](https://senseis.xmp.net/?CapturingRaceExercise2), [Capturing Race Exercise 3](https://senseis.xmp.net/?CapturingRaceExercise3), [Capturing Race Exercise 4](https://senseis.xmp.net/?CapturingRaceExercise4), [Capturing Race Exercise 5](https://senseis.xmp.net/?CapturingRaceExercise5), [Capturing Race Exercise 6](https://senseis.xmp.net/?CapturingRaceExercise6), [Capturing Race Exercise 7](https://senseis.xmp.net/?CapturingRaceExercise7), [Capturing Race Exercise 8](https://senseis.xmp.net/?CapturingRaceExercise8), [Capturing Race Exercise 10](https://senseis.xmp.net/?CapturingRaceExercise10), [Capturing Race Exercise 11](https://senseis.xmp.net/?CapturingRaceExercise11).

*Статьи: [CapturingRace](https://senseis.xmp.net/?CapturingRace).*

## 2.17 Общие и внешние дыхания

Закрывайте сначала внешние дыхания, общие оставляйте на конец. Закрывая общее, вы отнимаете дыхание и у себя.

Внешние дыхания: с наружной стороны групп.

```text
+----------------- 
|. . O . X O . X .
|. . O . X O . X .
|. . O . X O . X .
|. . O . X O X X .
|. . . O O X X . .
|. . . . . . . . .
```

Общие дыхания лежат между группами.

```text
 ------------------- 
 . X . O O . X . O .
 . X . O . . X . O .
 . X . O . X X . O .
 . X . O O X . O O .
 . X X X X O O O . .
 . . . . . . . . . .
```

**Задачи:** [Capturing Race Exercise 1](https://senseis.xmp.net/?CapturingRaceExercise1), [Capturing Race Exercise 2](https://senseis.xmp.net/?CapturingRaceExercise2), [Capturing Race Exercise 3](https://senseis.xmp.net/?CapturingRaceExercise3), [Capturing Race Exercise 4](https://senseis.xmp.net/?CapturingRaceExercise4), [Capturing Race Exercise 5](https://senseis.xmp.net/?CapturingRaceExercise5), [Capturing Race Exercise 6](https://senseis.xmp.net/?CapturingRaceExercise6), [Capturing Race Exercise 7](https://senseis.xmp.net/?CapturingRaceExercise7), [Capturing Race Exercise 8](https://senseis.xmp.net/?CapturingRaceExercise8), [Capturing Race Exercise 10](https://senseis.xmp.net/?CapturingRaceExercise10), [Capturing Race Exercise 11](https://senseis.xmp.net/?CapturingRaceExercise11).

*Статьи: [OutsideLiberties](https://senseis.xmp.net/?OutsideLiberties), [InsideLiberties](https://senseis.xmp.net/?InsideLiberties).*

## 2.23 Симметричный ответ

Белым не нужно выигрывать на доске: у них есть коми. Поэтому первый ответ часто делит доску пополам. Так сыграл и Го Сэйгэн в матче 1968 года.

Чёрные и белые встали на одной высоте. Нечётные ходы белых.

```text
|. . . . . . . . .|
|. . . X . 1 . . .|
|. . . . . . . . .|
```

Другой способ уравнять стороны. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . . . . . . .|
|. . . 2 . . X . .|
|. . . . . . . . .|
|. . . . . . . . .|
|. . O . . 1 . . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

*Статьи: [TheArtOf9x9Go/LM1](https://senseis.xmp.net/?TheArtOf9x9Go/LM1), [TheArtOf9x9Go/game1](https://senseis.xmp.net/?TheArtOf9x9Go/game1).*

## 2.27 Вторжение с двумя выходами

Если сторона открыта, встаньте в середину. Нападут слева, живите справа, и наоборот. Соперник не закроет оба пути одним ходом.

Открытая сторона. Камень можно сдвинуть в a или b.

```text
 ----- 
 . . .
 . a .
 . X .
 . b .
 . . .
```

Ход 8 оставляет a и b. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . . . . a . .|
|. . c . . 1 . 8 .|
|. . 6 7 . . . . .|
|. . 4 5 . . b . .|
|. . 2 3 . . . . .|
|. . . . . . . . .|
|. . . . . . . . .|
+-----------------+
```

**Осторожно.** У одной стороны здесь слишком много отдельных групп. Каждая новая должна жить сама.

```text
+-----------------+
|. . X . . . . . .|
|. . O . X O . O .|
|. . O O X X O . .|
|. . O X X . . O .|
|. X X O X X X X .|
|. . X O X . . . .|
|. X O O X . O O .|
|. . . O X O . . .|
|. . . X . . . O .|
+-----------------+
```

*Статьи: [9x9Strategy](https://senseis.xmp.net/?9x9Strategy).*

## 2.28 Проба снизу

Чёрные стоят высоко, под ними пусто. Белые кладут туда камень и уходят. Спасать его не нужно. Если чёрные тратят ходы на поимку, белые забирают верх.

Обычное начало: чёрные закрывают низ. Нечётные ходы чёрных.

```text
 ----- 
 . . .
 . . .
 . 2 .
 . . .
 . 1 .
 . . .
 . 3 .
 . . .
 . . .
 ----- 
```

Белые всё равно прилипают снизу. Нечётные ходы белых.

```text
 ----- 
 . . .
 . . .
 . O .
 . . .
 . X .
 . . .
 . X .
 . 1 .
 . . .
 ----- 
```

Камень оставлен, белые играют наверху. Нечётные ходы чёрных.

```text
+-----------------+
|. . . . . . . . .|
|. . . . . . . . .|
|. . . . O . . . .|
|. . 2 c . . . . .|
|. . . . X . . . .|
|. . . . . . . . .|
|. . . a X . . . .|
|. . . b O 1 . . .|
|. . . . . . . . .|
+-----------------+
```

*Статьи: [9x9Strategy](https://senseis.xmp.net/?9x9Strategy).*

## 2.29 Отдать камень и получить сторону

Угол закрыт, честно жить там трудно. Белые прилипают, режут и получают ходы снаружи. Чёрные сохраняют угол, белые забирают другую половину.

Проба под угловое усиление.

```text
 . . . .|
 . . X .|
 . . . .|
 . X . .|
 . O . .|
 . . . .|
 -------+
```

Чёрные защитили угол, белые вышли наружу. Нечётные ходы чёрных.

```text
|. . . . . . . . .|
|. . . . . . . X .|
|. . . 8 . . 4 . .|
|. . . . . 2 X 5 .|
|. . . . 6 1 O 3 .|
|. . . . . . 7 . .|
+-----------------+
```

**Осторожно.** Чёрные могли ответить иначе и построить внешнюю силу сами. Читайте оба ответа. Нечётные ходы чёрных.

```text
 . . . . . .|
 . . . X . .|
 . . . 3 . .|
 . 1 X 2 4 .|
 . a O . . .|
 . . . . . .|
 -----------+
```

*Статьи: [9x9Strategy](https://senseis.xmp.net/?9x9Strategy).*

## 2.30 Слишком много групп

Каждой живой группе нужны два глаза, а это камни и место. На 9×9 их хватает на одну или две. Прежде чем начать третью, посчитайте, какую вы готовы отдать.

Три группы.

```text
+-----------------+
|. . . . . . . . .|
|. . . X . . . . .|
|. O O . X X O . .|
|. . X . X O O . .|
|. X . . X X O . .|
|. O X X . . . . .|
|. O O O X X O . .|
|. . . . O X . . .|
|. . . O . X . . .|
+-----------------+
```

Четыре группы.

```text
+-----------------+
|. . X . . . . . .|
|. . O . X O . O .|
|. . O O X X O . .|
|. . O X X . . O .|
|. X X O X X X X .|
|. . X O X . . . .|
|. X O O X . O O .|
|. . . O X O . . .|
|. . . X . . . O .|
+-----------------+
```

*Статьи: [9x9Strategy](https://senseis.xmp.net/?9x9Strategy).*

# Форма и бой, 14–10 кю

## 3.01 Шестёрка 2×3 в углу

Ответ зависит от внешних дыханий. Нет дыханий: белые убивают. Одно: ко, причём белым нужно выиграть его дважды. Два и больше: чёрные живы.

Дыханий нет: чёрные не могут сыграть ни a, ни b. Нечётные ходы белых.

```text
+--------- 
|b 3 X O .
|2 1 X O .
|. a X O .
|X X X O .
|O O O O .
|. . . . .
```

Одно дыхание: ко. Нечётные ходы белых.

```text
+------------- 
|4 5 X . . . .
|1 2 X O . O .
|3 a X O . . .
|X X X O . . .
|O O O O . . .
|. . . . . . .
```

Два дыхания: белые играют так же, но не успевают. Нечётные ходы белых.

```text
+------------- 
|4 5 X . . . .
|1 2 X O . O .
|3 6 X O . . .
|X X X O . . .
|. O O O . . .
|. . . . . . .
|. O . . . . .
|. . . . . . .
```

**Осторожно.** При одном дыхании этот ход белых уже не работает. Нечётные ходы белых.

```text
+------------- 
|. 3 X . . . .
|2 1 X O . O .
|. 4 X O . . .
|X X X O . . .
|O O O O . . .
|. . . . . . .
```

*Статьи: [RectangularSixInTheCorner](https://senseis.xmp.net/?RectangularSixInTheCorner).*

## 3.02 Группа J

Живёт или гибнет по очереди хода. Белые показывают весь набор приёмов: ханэ, ход в жизненный пункт, спуск, вброс. Чёрные при своём ходе занимают тот же жизненный пункт.

Исходная фигура.

```text
+------------- 
|. . . . . . .
|. . X O . O .
|. . X O . . .
|X . X O . . .
|. X O . . . .
|. O O . . . .
|. . . . . . .
|. O . . . . .
|. . . . . . .
```

Ханэ 1, пункт 3, спуск 5, вброс 7. Нечётные ходы белых.

```text
+------------- 
|. 2 1 . . . .
|3 6 X O . O .
|4 . X O . . .
|X 7 X O . . .
|. X O . . . .
|5 O O . . . .
|. . . . . . .
|. O . . . . .
|. . . . . . .
```

С дополнительным ханэ чёрные живы.

```text
+------------- 
|. . . X . . .
|. . X O . O .
|. . X O . . .
|X . X O . . .
|. X O . . . .
|. O O . . . .
|. . . . . . .
```

**Осторожно.** Нет одного белого камня снаружи, и вместо смерти получается ко. Нечётные ходы белых.

```text
+------------- 
|. X O . . . .
|O 2 X O . O .
|4 6 X O . . .
|X 5 X O . . .
|7 X O . . . .
|X O O . . . .
|3 a . . . . .
|. 1 . . . . .
|. . . . . . .
```

**Задачи:** [Kyu Exercise 44](https://senseis.xmp.net/?KyuExercise44), [Gokyo Shumyo, Section 1, Problem 79](https://senseis.xmp.net/?GokyoShumyoSection1Problem79), [Gokyo Shumyo, Section 2, Problem 9](https://senseis.xmp.net/?GokyoShumyoSection2Problem9), [Gokyo Shumyo, Section 3, Problem 7](https://senseis.xmp.net/?GokyoShumyoSection3Problem7), [Gokyo Shumyo, Section 3, Problem 32](https://senseis.xmp.net/?GokyoShumyoSection3Problem32), [Shikatsu Myoki Tsumego Series 18](https://senseis.xmp.net/?ShikatsuMyokiTsumegoSeries18), [Leather Scroll Problem 80](https://senseis.xmp.net/?LeatherScrollProblem80), [Xuanxuan Qijing Problem 70](https://senseis.xmp.net/?XuanxuanQijingProblem70).

*Статьи: [JGroup](https://senseis.xmp.net/?JGroup).*

## 3.03 Группа-тренога и её варианты

Одна из самых маленьких живых групп в углу. Она жива без хода, но вы должны знать ответ на каждую из трёх атак.

Исходная фигура.

```text
+--------------- 
|. . . . . . . .
|. . X . . . . .
|. . X O O . O .
|. X O . . . . .
|. . O . . . . .
|. . . . . . . .
|. . O . . . . .
|. . . . . . . .
```

Три атаки белых: a, b, c.

```text
+--------------- 
|. . . . . . . .
|. . X b . . . .
|c . X O O . O .
|. X O . . . . .
|. a O . . . . .
|. . . . . . . .
|. . O . . . . .
|. . . . . . . .
```

Ответ на атаку a. Нечётные ходы белых.

```text
+--------------- 
|. . . . . . . .
|. . X . . . . .
|2 . X O O . O .
|. X O . . . . .
|. 1 O . . . . .
|. . . . . . . .
|. . O . . . . .
|. . . . . . . .
```

Самое сильное продолжение: чёрным нужен вброс 4. Нечётные ходы белых.

```text
+--------------- 
|4 1 8 . . . . .
|7 2 X . . . . .
|X 6 X O O . O .
|5 X O . . . . .
|3 O O . . . . .
|. . . . . . . .
|. . O . . . . .
|. . . . . . . .
```

**Осторожно.** Ход чёрных 4 здесь уже ошибка. Нечётные ходы белых.

```text
+--------------- 
|. 1 . . . . . .
|5 2 X . . . . .
|X . X O O . O .
|4 X O . . . . .
|3 O O . . . . .
|. . . . . . . .
|. . O . . . . .
|. . . . . . . .
```

**Задачи:** [Beginner Exercise 277](https://senseis.xmp.net/?BeginnerExercise277), [Kyu Exercise 85](https://senseis.xmp.net/?KyuExercise85), [Gokyo Shumyo, Section 3, Problem 81](https://senseis.xmp.net/?GokyoShumyoSection3Problem81).

*Статьи: [TripodGroup](https://senseis.xmp.net/?TripodGroup).*

## 3.07 Ханэ в голову двух и трёх камней

Обогнуть голову двух камней почти всегда большой ход. Он останавливает соперника и открывает дорогу вашим камням. Пункт нужен обоим.

a для чёрных, b для белых.

```text
 ------- 
 . . . .
 . x . .
 . X O .
 . X O .
 . b a .
 . . . .
```

Обычное продолжение после ханэ белых. Нечётные ходы белых.

```text
 ----------- 
 . . . . . .
 . . . . . .
 . b . X O .
 . . a X O .
 . 4 2 1 . .
 . d 3 5 c .
 . . . . . .
```

*Статьи: [HaneAtTheHeadOfTwoStones](https://senseis.xmp.net/?HaneAtTheHeadOfTwoStones).*

## 3.09 Нос и удар в основание

Найдите пункт, где соперник сделал бы глаз и хорошую форму. Ваш камень там заставит его соединиться комком.

Белые отнимают глаз. Нечётные ходы белых.

```text
 . . . . . .
 . . . O O .
 . O O X X .
 . O X a . .
 . O X . 1 .
 . . . . . .
```

Комок без глаза. Нечётные ходы белых.

```text
 . . . . . .
 . . . O O .
 . O O X X .
 . O X 2 . .
 . O X . 1 .
 . . . . . .
```

Если первыми ходят чёрные, форма прекрасная. Нечётные ходы чёрных.

```text
 . . . . . .
 . . . O O .
 . O O X X .
 . O X . . .
 . O X . 1 .
 . . . . . .
```

*Статьи: [EyeStealingTesuji](https://senseis.xmp.net/?EyeStealingTesuji).*

## 3.11 Журавлиное гнездо

Три камня почти окружены. Не закрывайте выход снаружи: белые прилипают изнутри, и на каждую попытку есть ответ.

Чёрные пытаются соединиться. Нечётные ходы чёрных.

```text
|. . . . . . . . .
|. . . O O . . . .
|. . O X . . . . .
|. . O X . 1 . X .
|. . O X . . . . .
|. . . O O . . . .
|. . . . . . . . .
```

Ход белых 2 ловит три камня. Нечётные ходы чёрных.

```text
|. . . . . . . . .
|. . . O O . . . .
|. . O X 5 6 . . .
|. . O X 2 1 7 X .
|. . O X 3 4 . . .
|. . . O O . . . .
|. . . . . . . . .
```

**Осторожно.** С четырьмя камнями приём работает, только если белый камень уже стоит рядом. Нечётные ходы чёрных.

```text
|. . . . . . . . .
|. . . O O . . . .
|. . O X 3 4 . . .
|. . O X 2 1 . X .
|. . O X 5 O . . .
|. . O X 6 . . . .
|. . . O O . . . .
|. . . . . . . . .
```

**Задачи:** [Gokyo Shumyo, Section 5, Problem 27](https://senseis.xmp.net/?GokyoShumyoSection5Problem27), [Gokyo Shumyo, Section 5, Problem 31](https://senseis.xmp.net/?GokyoShumyoSection5Problem31), [Gokyo Shumyo, Section 5, Problem 32](https://senseis.xmp.net/?GokyoShumyoSection5Problem32).

*Статьи: [CranesNestTesuji](https://senseis.xmp.net/?CranesNestTesuji).*

## 3.12 Свободная лестница и ловушка из двух камней

Иногда соперник успевает поставить встречные камни, но у него всё равно не больше двух дыханий. Читайте до конца: порядок ходов здесь важнее формы.

Можно ли поймать отмеченный камень?

```text
+------------- 
|. . . . . . .
|. O X . . . .
|. O X O . . .
|. O O X . X .
|. O X X . . .
|. . O X . . .
|. . O . . . .
|. . . . . . .
```

Да, но только этим порядком. Нечётные ходы чёрных.

```text
+--------------- 
|. . . . . . . .
|. O X 1 3 6 7 .
|. O X O 2 4 5 .
|. O O X . X . .
|. O X X . . . .
|. . O X . . . .
|. . O . . . . .
|. . . . . . . .
```

*Статьи: [LooseLadder](https://senseis.xmp.net/?LooseLadder).*

## 3.19 Перекрёстный разрез

Не начинайте с атари. Сначала найдите свой более слабый камень и подумайте о вытягивании: оно не даёт сопернику темпа.

Четыре камня режут друг друга. Нечётные ходы чёрных.

```text
 . . . .
 . O 1 .
 . X O .
 . . . .
```

*Статьи: [Crosscut](https://senseis.xmp.net/?Crosscut).*

## 3.27 Углы, стороны, центр

Восемь камней дают в углу 16 очков, у стороны 8, в центре 4. Для глаз угол тоже дешевле. Поэтому партию обычно начинают с углов.

Угол.

```text
+-------------------------------------+
|. . . . X . . . . . . . . . . X X O .|
|. . . . X . . . . . . . . . . X O . O|
|. . . . X . . . . . . . . . . X O O O|
|. . . . X . . . . . . . . . . X X X X|
|X X X X . . . . . . . . . . . . . . .|
|. . . . . . . . . . . . . . . . . . .|
```

Сторона.

```text
 -----------------+
 . X . . . . X . .|
 . X . . . . X . .|
 . . X X X X . . .|
 . . . . . . . . .|
 . . . . . . . . .|
 . . . . . . . . .|
 . . . . . . X X X|
 . . . . . . X O O|
 . . . . . X X O .|
 . . . . . X O . O|
 . . . . . X O O O|
 . . . . . X X X X|
 . . . . . . . . .|
```

Центр.

```text
 --------------- 
 . . . . . . . .
 . . . . . . . .
 . . . X X . . .
 . . X . . X . .
 . . X . . X . .
 . . . X X . . .
 . . . . . . . .
 . . . . . . . .
 . . X X X X X .
 . . X O O O X .
 . . X O . O X .
 . X O . O X . .
 . X O O O X . .
 . X X X X X . .
 . . . . . . . .
```

*Статьи: [CornersThenSidesThenCenter](https://senseis.xmp.net/?CornersThenSidesThenCenter).*

# Почему этот ход, 6–4 кю

## 5.01 Квадрат плотника

Белые почти всегда могут начать ко, а чёрные своим ходом живут почти любым способом. Главная атака: ход 2-2. Она работает и тогда, когда у чёрных есть внешние дыхания.

Исходная фигура. Обратите внимание: оба края открыты.

```text
+----------- 
|. d . c . .
|d a b X O .
|. b . X O .
|c X X X O .
|. O O O O .
|. . . . . .
```

Главная атака 2-2. Нечётные ходы белых.

```text
+----------- 
|. 2 . . a .
|. 1 . X O .
|. 3 . X O .
|4 X X X O .
|a O O O O .
|. . . . . .
```

Продолжение ведёт к ко. Нечётные ходы белых.

```text
+----------- 
|. X 2 1 3 .
|6 O 4 X O .
|5 O . X O .
|X X X X O .
|. O O O O .
|. . . . . .
```

Другая атака: зажим. Нечётные ходы белых.

```text
+----------- 
|. 5 6 3 . .
|. 2 . X O .
|. 1 4 X O .
|. X X X O .
|. O O O O .
|. . . . . .
```

**Осторожно.** Естественный ответ чёрных 4 оказывается ошибкой. Нечётные ходы белых.

```text
+----------------- 
|. . 4 3 6 . b b .
|7 2 . X O b b . .
|. 1 a X O . . . .
|5 X X X O . . . .
|. O O O O . . . .
|. . . . . . . . .
```

**Задачи:** [Kyu Exercise 215](https://senseis.xmp.net/?KyuExercise215), [Gokyo Shumyo, Section 1, Problem 50](https://senseis.xmp.net/?GokyoShumyoSection1Problem50), [Leather Scroll Problem 144](https://senseis.xmp.net/?LeatherScrollProblem144), [Xuanxuan Qijing Problem 322](https://senseis.xmp.net/?XuanxuanQijingProblem322).

*Статьи: [CarpentersSquare](https://senseis.xmp.net/?CarpentersSquare).*
