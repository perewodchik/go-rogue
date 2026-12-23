// Проба отдельного потока. Настоящий движок придёт сюда на шаге 1.4.
addEventListener('message', (event: MessageEvent<number>) => postMessage(event.data * 2))
