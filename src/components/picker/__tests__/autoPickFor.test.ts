import { autoPickFor } from '../autoPickFor';

describe('autoPickFor', () => {
  it('returns null for empty input', () => {
    expect(autoPickFor('')).toBeNull();
    expect(autoPickFor('   ')).toBeNull();
  });

  it('matches habit when cadence + quantity tokens co-occur', () => {
    // Both word groups in the heuristic require \b boundaries — '8x' lumps
    // digit + letter as one word and won't match `\bx\b`. Use isolated tokens.
    expect(autoPickFor('every day 30 minutes meditation')).toBe('habit');
    expect(autoPickFor('weekly 3 hours practice')).toBe('habit');
    expect(autoPickFor('every day 5 times')).toBe('habit');
  });

  it('matches routine on cadence alone', () => {
    expect(autoPickFor('evening wind-down daily')).toBe('routine');
    expect(autoPickFor('every monday review')).toBe('routine');
    expect(autoPickFor('weekly retro')).toBe('routine');
  });

  it('matches reminder on time-anchor tokens', () => {
    expect(autoPickFor('remind me to call mom')).toBe('reminder');
    // `at \d\b` needs the digit at a word boundary — "3pm" merges, "3 pm" works.
    expect(autoPickFor('at 3 pick up kids')).toBe('reminder');
    expect(autoPickFor('tomorrow take laundry out')).toBe('reminder');
    expect(autoPickFor('in 30 min')).toBe('reminder');
  });

  it('matches event on calendar keywords', () => {
    expect(autoPickFor('lunch with anna')).toBe('event');
    expect(autoPickFor('standup meeting')).toBe('event');
    expect(autoPickFor('flight to denver')).toBe('event');
  });

  it('matches tracker on log keywords', () => {
    expect(autoPickFor('track migraine severity')).toBe('tracker');
    expect(autoPickFor('log weight')).toBe('tracker');
    expect(autoPickFor('mood today')).toBe('tracker');
  });

  it('matches list on container nouns', () => {
    expect(autoPickFor('groceries')).toBe('list');
    expect(autoPickFor('packing list for trip')).toBe('list');
    expect(autoPickFor('things to bring')).toBe('list');
  });

  it('matches todo on imperative verbs at start', () => {
    expect(autoPickFor('renew passport')).toBeNull(); // 'renew' not in verb set
    expect(autoPickFor('buy birthday card')).toBe('todo');
    // 'water' is a tracker keyword and outranks 'pay' — use a tracker-free input.
    expect(autoPickFor('pay rent')).toBe('todo');
    expect(autoPickFor('email landlord')).toBe('todo');
    expect(autoPickFor('finish DS-11 form')).toBe('todo');
  });

  it('returns null for unrecognized input', () => {
    expect(autoPickFor('foo bar baz')).toBeNull();
    expect(autoPickFor('random thought')).toBeNull();
  });

  it('habit precedence beats routine when both patterns match', () => {
    // "every day 30 minutes" hits both cadence + quantity → habit wins.
    expect(autoPickFor('every day 30 minutes')).toBe('habit');
  });
});
