import {it,expect,vi} from 'vitest';
import {rentalSchema} from '@/lib/rental-validation';
import {rentalEndDate} from '@/lib/rental-dates';
it('blocks a past start using Vietnam date rather than visitor timezone',()=>{vi.useFakeTimers();vi.setSystemTime(new Date('2026-10-15T18:00:00Z'));try{expect(rentalSchema.safeParse({name:'Test Guest',email:'test@example.com',phone:'+447700900123',vehicleId:'blue',rentalPlan:'day',startDate:'2026-10-15',endDate:'2026-10-17',pickup:'hcm',address:'S1.02',locale:'en',consent:true}).success).toBe(false);}finally{vi.useRealTimers();}});
it.each([
  ["day", "2026-12-25", "2026-12-28"],
  ["week", "2026-12-25", "2027-01-01"],
  ["month", "2026-12-25", "2027-01-25"],
  ["month", "2027-01-31", "2027-02-28"],
  ["quarter", "2026-11-30", "2027-02-28"],
  ["half-year", "2026-12-25", "2027-06-25"],
  ["year", "2028-02-29", "2029-02-28"],
])("returns a %s rental from %s on %s", (plan, start, end) => {
  expect(rentalEndDate(plan, start)).toBe(end);
});
it("has no return date until the plan and start date are valid", () => {
  expect(rentalEndDate("", "2026-12-25")).toBe("");
  expect(rentalEndDate("day", "")).toBe("");
  expect(rentalEndDate("day", "2026-02-30")).toBe("");
});
