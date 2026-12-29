import { Activity, Team, User, Workout } from '../models/index.js';

const activityTypes = new Set(['run', 'walk', 'cycle', 'strength']);

type JsonRecord = Record<string, unknown>;

function isRecord(value: unknown): value is JsonRecord {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

function httpError(status: number, message: string) {
  return Object.assign(new Error(message), { status });
}

function requiredText(value: unknown, field: string) {
  if (typeof value !== 'string' || value.trim().length === 0) {
    throw httpError(400, `${field} is required`);
  }
  return value.trim();
}

function objectId(value: unknown, field: string) {
  if (typeof value !== 'string' || !/^[\da-f]{24}$/i.test(value)) {
    throw httpError(400, `${field} must be a valid ID`);
  }
  return value;
}

export async function listActivities() {
  return Activity.find().lean();
}

export async function createActivity(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Activity details are required');

  const userId = objectId(input.userId, 'userId');
  const teamId = objectId(input.teamId, 'teamId');
  const type = requiredText(input.type, 'type').toLowerCase();
  if (!activityTypes.has(type)) throw httpError(400, 'type must be run, walk, cycle, or strength');
  if (typeof input.minutes !== 'number' || !Number.isFinite(input.minutes) || input.minutes <= 0) {
    throw httpError(400, 'minutes must be a positive number');
  }

  const [user, team] = await Promise.all([
    User.findById(userId).select('_id'),
    Team.findById(teamId).select('_id'),
  ]);
  if (!user) throw httpError(404, 'User not found');
  if (!team) throw httpError(404, 'Team not found');

  return Activity.create({
    user: user._id,
    team: team._id,
    type,
    minutes: input.minutes,
    points: input.minutes,
    occurredAt: new Date(),
  });
}

export async function listTeams() {
  return Team.find().lean();
}

export async function createTeam(input: unknown) {
  if (!isRecord(input)) throw httpError(400, 'Team details are required');

  const name = requiredText(input.name, 'name');
  const mascot = requiredText(input.mascot, 'mascot');
  if (input.members !== undefined && !Array.isArray(input.members)) {
    throw httpError(400, 'members must be an array of user IDs');
  }

  const memberIds = (input.members ?? []).map((member) => objectId(member, 'member'));
  const uniqueMemberIds = [...new Set(memberIds)];
  const members = await User.find({ _id: { $in: uniqueMemberIds } }).select('_id').lean();
  if (members.length !== uniqueMemberIds.length) throw httpError(404, 'One or more team members were not found');

  return Team.create({ name, mascot, members: uniqueMemberIds });
}

export async function getLeaderboard() {
  const totals = await Activity.aggregate<{ teamName: string; totalPoints: number }>([
    { $group: { _id: '$team', totalPoints: { $sum: '$points' } } },
    { $lookup: { from: Team.collection.name, localField: '_id', foreignField: '_id', as: 'team' } },
    { $unwind: '$team' },
    { $sort: { totalPoints: -1, 'team.name': 1 } },
    { $project: { _id: 0, teamName: '$team.name', totalPoints: 1 } },
  ]);

  return totals.map((entry, index) => ({ ...entry, rank: index + 1 }));
}

export async function suggestWorkouts(userEmail: string) {
  const user = await User.findOne({ email: userEmail.trim().toLowerCase() }).select('_id fitnessGoal').lean();
  if (!user) throw httpError(404, 'User not found');

  const recentActivity = await Activity.findOne({ user: user._id }).sort({ occurredAt: -1 }).select('type').lean();
  const activityFocus: Record<string, string> = {
    run: 'endurance',
    cycle: 'endurance',
    strength: 'strength',
    walk: 'mobility',
  };
  const recentFocus = recentActivity ? activityFocus[recentActivity.type] : undefined;
  const preferredFocuses = [...new Set([recentFocus, user.fitnessGoal].filter((focus): focus is string => Boolean(focus)))];
  const matchingWorkouts = await Workout.find({ focus: { $in: preferredFocuses } }).sort({ title: 1 }).lean();
  const workouts = matchingWorkouts.length > 0 ? matchingWorkouts : await Workout.find().sort({ title: 1 }).lean();
  const focus = recentFocus && matchingWorkouts.some((workout) => workout.focus === recentFocus)
    ? recentFocus
    : user.fitnessGoal;
  const reason = recentFocus === focus
    ? `Recommended based on your recent ${recentActivity?.type} activity.`
    : `Recommended to support your ${user.fitnessGoal} fitness goal.`;

  return workouts.map((workout) => ({ ...workout, reason }));
}

export { User };
