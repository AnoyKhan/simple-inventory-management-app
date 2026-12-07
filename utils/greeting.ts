const dhakaTimeFormatter = new Intl.DateTimeFormat("en-US", {
  timeZone: "Asia/Dhaka",
  hour: "2-digit",
  hourCycle: "h23",
  minute: "2-digit",
  second: "2-digit",
});

const greetingBoundaries = [
  { hour: 5, greeting: "Good Morning" },
  { hour: 12, greeting: "Good Afternoon" },
  { hour: 17, greeting: "Good Evening" },
  { hour: 21, greeting: "Good Night" },
] as const;

function getDhakaTimeParts(date: Date) {
  const parts = dhakaTimeFormatter.formatToParts(date);
  return {
    hour: Number(parts.find((part) => part.type === "hour")?.value),
    minute: Number(parts.find((part) => part.type === "minute")?.value),
    second: Number(parts.find((part) => part.type === "second")?.value),
  };
}

export function getBangladeshGreeting(date: Date = new Date()): string {
  const { hour } = getDhakaTimeParts(date);
  const boundary = [...greetingBoundaries]
    .reverse()
    .find((item) => hour >= item.hour);
  return boundary?.greeting ?? "Good Night";
}

export function millisecondsUntilNextGreetingChange(
  date: Date = new Date(),
): number {
  const { hour, minute, second } = getDhakaTimeParts(date);
  const currentMinute = hour * 60 + minute;
  const nextBoundary = greetingBoundaries.find(
    (item) => item.hour * 60 > currentMinute,
  );
  const minutesUntilBoundary = nextBoundary
    ? nextBoundary.hour * 60 - currentMinute
    : 24 * 60 - currentMinute + greetingBoundaries[0].hour * 60;

  return Math.max(
    1,
    minutesUntilBoundary * 60_000 -
      second * 1_000 -
      date.getMilliseconds(),
  );
}
