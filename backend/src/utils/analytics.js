const { differenceInDays, addDays, parseISO } = require('date-fns');

function computeBmi(heightCm, weightKg) {
  const heightM = heightCm / 100;
  const bmi = weightKg / (heightM * heightM);
  return Number(bmi.toFixed(2));
}

function predictMaintenance({ records, equipment }) {
  const sorted = records
    .map((rec) => ({ ...rec, date: parseISO(rec.maintenance_date) }))
    .sort((a, b) => a.date - b.date);

  if (sorted.length === 0) {
    const defaultInterval = 45;
    const nextDate = addDays(parseISO(equipment.last_maintenance), defaultInterval);
    return {
      averageInterval: defaultInterval,
      nextDate,
      risk: 'Trung bình',
      rationale: 'Chưa có lịch sử bảo dưỡng, áp dụng mặc định 45 ngày'
    };
  }

  const intervals = [];
  for (let i = 1; i < sorted.length; i += 1) {
    intervals.push(differenceInDays(sorted[i].date, sorted[i - 1].date));
  }

  const averageInterval = intervals.length
    ? Math.round(intervals.reduce((sum, day) => sum + day, 0) / intervals.length)
    : 45;

  const lastDate = sorted[sorted.length - 1].date;
  const nextDate = addDays(lastDate, averageInterval);
  const daysSinceLast = differenceInDays(new Date(), lastDate);

  let risk = 'Thấp';
  if (daysSinceLast > averageInterval * 1.2 || equipment.usage_per_week > 30) {
    risk = 'Cao';
  } else if (daysSinceLast > averageInterval * 0.8 || equipment.usage_per_week > 20) {
    risk = 'Trung bình';
  }

  const rationale = `Khoảng cách trung bình ${averageInterval} ngày, lần gần nhất cách đây ${daysSinceLast} ngày`;

  return {
    averageInterval,
    nextDate,
    risk,
    rationale
  };
}

function assessEquipmentHealth(equipment, records) {
  const lastRecord = records.sort((a, b) => (a.maintenance_date < b.maintenance_date ? 1 : -1))[0];
  const baseScore = equipment.condition_score || 70;
  const penalty = equipment.usage_per_week > 25 ? 10 : equipment.usage_per_week > 15 ? 5 : 0;
  const score = Math.max(40, Math.min(100, baseScore - penalty));
  let alert = 'Thấp';
  if (score < 60) {
    alert = 'Cao';
  } else if (score < 75) {
    alert = 'Trung bình';
  }
  return {
    score,
    alert,
    recommendation: lastRecord ? `Theo dõi sau bảo dưỡng ${lastRecord.maintenance_date}` : 'Chưa có lịch sử bảo dưỡng'
  };
}

module.exports = {
  computeBmi,
  predictMaintenance,
  assessEquipmentHealth
};
