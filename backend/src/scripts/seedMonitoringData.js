require('dotenv').config();
const { v4: uuid } = require('uuid');
const prisma = require('../config/db');

const DUTY_NOTE_META_PREFIX = '[[DUTY_META]]';
const EVENT_SETUP_KEY_PREFIX = 'calendar_event_setup::';
const EVENT_RESPONSES_KEY_PREFIX = 'calendar_event_responses::';
const SEED_TAG = '[SEED_MONITORING]';

function todayISO() {
  return new Date().toISOString().slice(0, 10);
}

function composeDutyNote(note, startTime, endTime) {
  const payload = JSON.stringify({
    ...(startTime ? { start_time: startTime } : {}),
    ...(endTime ? { end_time: endTime } : {})
  });
  return `${DUTY_NOTE_META_PREFIX}${payload}\n${SEED_TAG} ${note}`.trim();
}

async function seedDutyData(date) {
  const soldiers = await prisma.soldier.findMany({
    where: { status: 'active' },
    select: {
      soldier_id: true,
      full_name: true,
      rank: true,
      unit: true,
      position: true
    },
    take: 10
  });

  if (!soldiers.length) {
    throw new Error('Khong co quan nhan active de seed duty monitoring');
  }

  const existingSeedDuties = await prisma.dutySchedule.findMany({
    where: {
      date,
      note: { contains: SEED_TAG }
    },
    select: { duty_id: true }
  });

  if (existingSeedDuties.length) {
    const ids = existingSeedDuties.map((d) => d.duty_id);
    await prisma.dutyResult.deleteMany({ where: { duty_id: { in: ids } } });
    await prisma.dutySchedule.deleteMany({ where: { duty_id: { in: ids } } });
  }

  const templates = [
    { type: 'TRUC_BAN', shift: 'Sang', start: '06:00', end: '12:00', status: 'HOAN_THANH', note: 'Kiem soat cong so 1' },
    { type: 'TRUC_BAN', shift: 'Chieu', start: '12:00', end: '18:00', status: 'VANG', note: 'Co mat tre tai chot trung tam' },
    { type: 'TRUC_DOAN', shift: 'Dem', start: '18:00', end: '23:30', status: 'HOAN_THANH', note: 'Truc phong tac chien' },
    { type: 'CONG_TAC', shift: '24h', start: '08:00', end: '17:00', status: 'DOI_CA', note: 'Tuan tra dia ban ven doanh trai' },
    { type: 'NHIEM_VU_DAC_BIET', shift: 'Sang', start: '07:00', end: '11:30', status: 'HOAN_THANH', note: 'Bao dam an toan su kien dia phuong' },
    { type: 'HUAN_LUYEN', shift: 'Chieu', start: '14:00', end: '17:00', status: 'NGHI_PHEP', note: 'Huan luyen bo binh cap dai doi' },
    { type: 'TRUC_DOAN', shift: 'Sang', start: '06:30', end: '11:30', status: 'HOAN_THANH', note: 'Truc thong tin lien lac' },
    { type: 'TRUC_BAN', shift: 'Dem', start: '19:00', end: '23:00', status: 'HOAN_THANH', note: 'Bao ve kho vat tu' }
  ];

  const schedules = templates.map((tpl, idx) => {
    const soldier = soldiers[idx % soldiers.length];
    return {
      duty_id: uuid(),
      soldier_id: soldier.soldier_id,
      soldier_name: soldier.full_name,
      rank: soldier.rank || 'Binh nhat',
      unit: soldier.unit || 'Tieu doan 1',
      position: soldier.position || 'Chien si',
      date,
      type: tpl.type,
      shift: tpl.shift,
      note: composeDutyNote(tpl.note, tpl.start, tpl.end),
      status: tpl.status
    };
  });

  await prisma.dutySchedule.createMany({
    data: schedules.map(({ status, ...rest }) => rest)
  });

  const dutyResults = schedules
    .filter((s) => s.status !== 'SCHEDULED')
    .map((s) => ({
      result_id: uuid(),
      duty_id: s.duty_id,
      soldier_id: s.soldier_id,
      date,
      status: s.status,
      check_in: s.status === 'VANG' ? null : (s.shift === 'Dem' ? '18:55' : '06:55'),
      check_out: s.status === 'VANG' ? null : (s.shift === 'Dem' ? '23:05' : '12:05'),
      note: `${SEED_TAG} Ket qua thuc te cho duty ${s.type}`
    }));

  await prisma.dutyResult.createMany({ data: dutyResults });

  return {
    dutyCount: schedules.length,
    resultCount: dutyResults.length,
    soldierCount: soldiers.length
  };
}

async function seedCalendarData(date) {
  const events = [
    {
      event_id: '11111111-1111-4111-8111-111111111111',
      title: 'Hop phoi hop lien nganh bao dam an ninh khu vuc',
      date,
      time: '08:30',
      location: 'So chi huy khu vuc A',
      type: 'meeting',
      unit: 'Cong an dia phuong',
      participants: 18
    },
    {
      event_id: '22222222-2222-4222-8222-222222222222',
      title: 'Dien tap xu ly tinh huong vi pham ky luat',
      date,
      time: '15:00',
      location: 'San huan luyen tieu doan',
      type: 'training',
      unit: 'Canh sat giao thong',
      participants: 24
    }
  ];

  for (const event of events) {
    await prisma.calendarEvent.upsert({
      where: { event_id: event.event_id },
      update: {
        title: event.title,
        date: event.date,
        time: event.time,
        location: event.location,
        type: event.type,
        unit: event.unit,
        participants: event.participants
      },
      create: event
    });

    const setupKey = `${EVENT_SETUP_KEY_PREFIX}${event.event_id}`;
    const responseKey = `${EVENT_RESPONSES_KEY_PREFIX}${event.event_id}`;

    await prisma.systemConfig.upsert({
      where: { key: setupKey },
      update: {
        value: {
          type: event.type,
          start_date: date,
          end_date: date,
          start_time: event.time,
          end_time: event.type === 'meeting' ? '10:00' : '17:00',
          setup: event.type === 'meeting'
            ? { agenda: 'Phoi hop xu ly tinh huong doi tuong vi pham', materials: ['Phuong an A', 'So do khu vuc'] }
            : { objective: 'Nang cao nang luc giam sat luc luong', required_items: ['So truc', 'Bo dam'] },
          linked_training_session_id: null,
          updated_at: new Date().toISOString()
        },
        description: `${SEED_TAG} Workflow setup cho su kien ${event.event_id}`
      },
      create: {
        key: setupKey,
        value: {
          type: event.type,
          start_date: date,
          end_date: date,
          start_time: event.time,
          end_time: event.type === 'meeting' ? '10:00' : '17:00',
          setup: event.type === 'meeting'
            ? { agenda: 'Phoi hop xu ly tinh huong doi tuong vi pham', materials: ['Phuong an A', 'So do khu vuc'] }
            : { objective: 'Nang cao nang luc giam sat luc luong', required_items: ['So truc', 'Bo dam'] },
          linked_training_session_id: null,
          updated_at: new Date().toISOString()
        },
        description: `${SEED_TAG} Workflow setup cho su kien ${event.event_id}`
      }
    });

    await prisma.systemConfig.upsert({
      where: { key: responseKey },
      update: {
        value: {
          event_id: event.event_id,
          updated_at: new Date().toISOString(),
          items: [
            {
              interaction_id: uuid(),
              event_id: event.event_id,
              action: event.type === 'meeting' ? 'confirm_meeting_attendance' : 'checkin_training',
              note: `${SEED_TAG} Da xac nhan tham gia`,
              payload: {},
              actor_user_id: null,
              actor_role: 'operator',
              soldier_id: null,
              soldier_name: 'To cong tac 1',
              status: 'processed',
              processing_note: `${SEED_TAG} Da tiep nhan`,
              processed_by_user_id: null,
              processed_by_role: 'commander',
              processed_at: new Date().toISOString(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            },
            {
              interaction_id: uuid(),
              event_id: event.event_id,
              action: event.type === 'meeting' ? 'submit_meeting_question' : 'submit_training_note',
              note: `${SEED_TAG} Bao cao can bo sung luc luong`,
              payload: { priority: 'high' },
              actor_user_id: null,
              actor_role: 'operator',
              soldier_id: null,
              soldier_name: 'To cong tac 2',
              status: 'pending',
              processing_note: '',
              processed_by_user_id: null,
              processed_by_role: null,
              processed_at: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ]
        },
        description: `${SEED_TAG} Interactions cho su kien ${event.event_id}`
      },
      create: {
        key: responseKey,
        value: {
          event_id: event.event_id,
          updated_at: new Date().toISOString(),
          items: [
            {
              interaction_id: uuid(),
              event_id: event.event_id,
              action: event.type === 'meeting' ? 'confirm_meeting_attendance' : 'checkin_training',
              note: `${SEED_TAG} Da xac nhan tham gia`,
              payload: {},
              actor_user_id: null,
              actor_role: 'operator',
              soldier_id: null,
              soldier_name: 'To cong tac 1',
              status: 'processed',
              processing_note: `${SEED_TAG} Da tiep nhan`,
              processed_by_user_id: null,
              processed_by_role: 'commander',
              processed_at: new Date().toISOString(),
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            },
            {
              interaction_id: uuid(),
              event_id: event.event_id,
              action: event.type === 'meeting' ? 'submit_meeting_question' : 'submit_training_note',
              note: `${SEED_TAG} Bao cao can bo sung luc luong`,
              payload: { priority: 'high' },
              actor_user_id: null,
              actor_role: 'operator',
              soldier_id: null,
              soldier_name: 'To cong tac 2',
              status: 'pending',
              processing_note: '',
              processed_by_user_id: null,
              processed_by_role: null,
              processed_at: null,
              created_at: new Date().toISOString(),
              updated_at: new Date().toISOString()
            }
          ]
        },
        description: `${SEED_TAG} Interactions cho su kien ${event.event_id}`
      }
    });
  }

  return { eventCount: events.length };
}

async function main() {
  const date = todayISO();
  const duty = await seedDutyData(date);
  const calendar = await seedCalendarData(date);

  console.log('Seed monitoring data success');
  console.log(JSON.stringify({ date, ...duty, ...calendar }, null, 2));
}

main()
  .catch((error) => {
    console.error('Seed monitoring data failed:', error);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
