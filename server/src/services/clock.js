// Injectable time source. Production uses the system clock; tests pass a controllable fake.
export const systemClock = { now: () => Date.now() };