import { Activity, Team, User, Workout } from '../models/index.js';

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function isNonEmptyString(value: unknown): value is string {
  return typeof value === 'string' && value.trim().length > 0;
}

function isObjectId(value: unknown): value is string {
  return typeof value === 'string' && /^[\da-f]{24}$/i.test(value);
}

function httpError(message: string, status: number) {
  return Object.assign(new Error(message), { status });
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError('Activity details are required', 400);
  const { userId, teamId, type, minutes } = input;
  if (!isObjectId(userId) || !isObjectId(teamId)) {
    throw httpError('Valid userId and teamId are required', 400);
  }
  if (!isNonEmptyString(type) || typeof minutes !== 'number' || !Number.isFinite(minutes) || minutes < 1) {
    throw httpError('A type and positive minutes value are required', 400);
  }

  const [userExists, teamExists] = await Promise.all([
    User.exists({ _id: userId }),
    Team.exists({ _id: teamId }),
  ]);
  if (!userExists || !teamExists) throw httpError('The selected user or team does not exist', 404);

  return Activity.create({
    user: userId,
    team: teamId,
    type: type.trim(),
    minutes,
    points: minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw httpError('Team details are required', 400);
  const { name, mascot } = input;
  const members = input.members ?? [];
  if (!isNonEmptyString(name) || !isNonEmptyString(mascot)) {
    throw httpError('A team name and mascot are required', 400);
  }
  if (!Array.isArray(members) || !members.every(isObjectId)) {
    throw httpError('Team members must be valid user IDs', 400);
  }

  const memberIds = [...new Set(members)];
  if (memberIds.length > 0) {
    const existingMembers = await User.countDocuments({ _id: { $in: memberIds } });
    if (existingMembers !== memberIds.length) throw httpError('One or more team members do not exist', 404);
  }

  return Team.create({ name: name.trim(), mascot: mascot.trim(), members: memberIds });
}

export async function getLeaderboard() {
  const [teams, totals] = await Promise.all([
    Team.find().lean(),
    Activity.aggregate([{ $group: { _id: '$team', totalPoints: { $sum: '$points' } } }]),
  ]);
  const pointsByTeam = new Map<string, number>(
    totals.map((total) => [total._id.toString(), total.totalPoints]),
  );
  return teams
    .map((team) => ({
      teamName: team.name,
      totalPoints: pointsByTeam.get(team._id.toString()) ?? 0,
    }))
    .sort((left, right) => right.totalPoints - left.totalPoints || left.teamName.localeCompare(right.teamName))
    .map((team, index) => ({ ...team, rank: index + 1 }));
}

function focusForActivity(type: string): string {
  const normalizedType = type.trim().toLowerCase();
  if (['run', 'running', 'cycle', 'cycling', 'walk', 'walking', 'swim', 'swimming', 'cardio'].includes(normalizedType)) {
    return 'endurance';
  }
  if (['strength', 'weightlifting', 'weights'].includes(normalizedType)) return 'strength';
  return normalizedType;
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail }).lean();
  if (!user) throw httpError('No user found for that email address', 404);

  const [workouts, recentActivities] = await Promise.all([
    Workout.find().lean(),
    Activity.find({ user: user._id }).sort({ occurredAt: -1 }).limit(10).lean(),
  ]);
  const goalFocus = user.fitnessGoal?.trim().toLowerCase();
  const recentFocus = recentActivities[0] ? focusForActivity(recentActivities[0].type) : undefined;
  const preferredFocus = [goalFocus, recentFocus].find((focus) => workouts.some((workout) => workout.focus.toLowerCase() === focus));
  const reason = preferredFocus === goalFocus && goalFocus
    ? `Recommended to support your ${goalFocus} goal.`
    : recentActivities[0]
      ? `Recommended based on your recent ${recentActivities[0].type} activity.`
      : 'Recommended based on your fitness goal.';

  return workouts
    .slice()
    .sort((left, right) => Number(right.focus.toLowerCase() === preferredFocus) - Number(left.focus.toLowerCase() === preferredFocus))
    .map((workout) => ({ ...workout, reason }));
}

export { User };
