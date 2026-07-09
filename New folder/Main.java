import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.*;

public class Main {

    // Define the light sets
    private static final List<Integer> EVEN_SET = Arrays.asList(2, 4, 6);
    private static final List<Integer> ODD_SET = Arrays.asList(1, 3, 5, 7);

    // Official Gazetted Central Government Holidays of India (2026)
    private static final Map<String, String> GOVT_HOLIDAYS_2026 = new LinkedHashMap<>();
    static {
        GOVT_HOLIDAYS_2026.put("2026-01-26", "Republic Day");
        GOVT_HOLIDAYS_2026.put("2026-03-04", "Holi");
        GOVT_HOLIDAYS_2026.put("2026-03-21", "Id-ul-Fitr");
        GOVT_HOLIDAYS_2026.put("2026-03-26", "Ram Navami");
        GOVT_HOLIDAYS_2026.put("2026-03-31", "Mahavir Jayanti");
        GOVT_HOLIDAYS_2026.put("2026-04-03", "Good Friday");
        GOVT_HOLIDAYS_2026.put("2026-05-01", "Buddha Purnima");
        GOVT_HOLIDAYS_2026.put("2026-05-27", "Id-ul-Zuha (Bakrid)");
        GOVT_HOLIDAYS_2026.put("2026-06-26", "Muharram");
        GOVT_HOLIDAYS_2026.put("2026-08-15", "Independence Day");
        GOVT_HOLIDAYS_2026.put("2026-08-26", "Id-e-Milad");
        GOVT_HOLIDAYS_2026.put("2026-09-04", "Janmashtami");
        GOVT_HOLIDAYS_2026.put("2026-10-02", "Mahatma Gandhi's Birthday");
        GOVT_HOLIDAYS_2026.put("2026-10-20", "Dussehra");
        GOVT_HOLIDAYS_2026.put("2026-11-08", "Diwali (Deepavali)");
        GOVT_HOLIDAYS_2026.put("2026-11-24", "Guru Nanak's Birthday");
        GOVT_HOLIDAYS_2026.put("2026-12-25", "Christmas Day");
    }

    // Enum representing the active phase
    enum Phase {
        ODD, EVEN;

        public Phase toggle() {
            return this == ODD ? EVEN : ODD;
        }

        public List<Integer> getLights() {
            return this == ODD ? ODD_SET : EVEN_SET;
        }
    }

    // Class representing a specific calendar date in 2026
    static class CalendarDay {
        LocalDate date;
        String holidayName; // null if not a holiday
        boolean isSunday;

        public CalendarDay(LocalDate date) {
            this.date = date;
            this.isSunday = date.getDayOfWeek().getValue() == 7;    // 7 = Sunday
            
            // Check government holidays
            String dateStr = date.toString(); // YYYY-MM-DD
            if (GOVT_HOLIDAYS_2026.containsKey(dateStr)) {
                this.holidayName = GOVT_HOLIDAYS_2026.get(dateStr);
            } else {
                this.holidayName = null;
            }
        }

        public boolean isHoliday() {
            return holidayName != null;
        }
    }

    public static void main(String[] args) {
        Scanner scanner = new Scanner(System.in);
        System.out.println("=================================================");
        System.out.println("   LIGHT POOL 2026 GOVERNMENT HOLIDAY SIMULATOR  ");
        System.out.println("=================================================");

        while (true) {
            System.out.println("\nSelect an Option:");
            System.out.println("1. View list of 2026 Central Government Holidays");
            System.out.println("2. Simulate a Month of 2026 (Phase Alternation)");
            System.out.println("3. Simulate the entire year 2026");
            System.out.println("4. Exit");
            System.out.print("Enter choice (1-4): ");
            
            String choice = scanner.nextLine().trim();
            if (choice.equals("1")) {
                printGovtHolidays();
            } else if (choice.equals("2")) {
                int month = promptForMonth(scanner);
                if (month >= 1 && month <= 12) {
                    List<CalendarDay> monthDays = generateMonthDays(month);
                    Phase startPhase = promptForPhase(scanner);
                    runSimulation(monthDays, startPhase);
                }
            } else if (choice.equals("3")) {
                List<CalendarDay> yearDays = generateYearDays();
                Phase startPhase = promptForPhase(scanner);
                runSimulation(yearDays, startPhase);
            } else if (choice.equals("4")) {
                System.out.println("Exiting. Thank you!");
                break;
            } else {
                System.out.println("Invalid choice. Please try again.");
            }
        }
        scanner.close();
    }

    private static void printGovtHolidays() {
        System.out.println("\n--- Central Government Gazetted Holidays (2026) ---");
        System.out.printf("%-15s | %-12s | %s%n", "Date", "Day", "Holiday Name");
        System.out.println("------------------------------------------------------------------");
        for (Map.Entry<String, String> entry : GOVT_HOLIDAYS_2026.entrySet()) {
            LocalDate date = LocalDate.parse(entry.getKey());
            String dayOfWeek = date.getDayOfWeek().name();
            dayOfWeek = dayOfWeek.charAt(0) + dayOfWeek.substring(1).toLowerCase();
            System.out.printf("%-15s | %-12s | %s%n", entry.getKey(), dayOfWeek, entry.getValue());
        }
    }

    private static int promptForMonth(Scanner scanner) {
        while (true) {
            System.out.print("Enter month number (1-12) to simulate: ");
            try {
                int m = Integer.parseInt(scanner.nextLine().trim());
                if (m >= 1 && m <= 12) {
                    return m;
                }
            } catch (NumberFormatException e) {
                // fall through
            }
            System.out.println("Invalid month. Enter a number between 1 and 12.");
        }
    }

    private static Phase promptForPhase(Scanner scanner) {
        System.out.print("Select month starting phase (O for Odd, E for Even) [default: O]: ");
        String ans = scanner.nextLine().trim().toUpperCase();
        return ans.equals("E") ? Phase.EVEN : Phase.ODD;
    }

    private static List<CalendarDay> generateMonthDays(int month) {
        List<CalendarDay> list = new ArrayList<>();
        LocalDate start = LocalDate.of(2026, month, 1);
        int length = start.lengthOfMonth();
        for (int d = 1; d <= length; d++) {
            list.add(new CalendarDay(LocalDate.of(2026, month, d)));
        }
        return list;
    }

    private static List<CalendarDay> generateYearDays() {
        List<CalendarDay> list = new ArrayList<>();
        LocalDate start = LocalDate.of(2026, 1, 1);
        LocalDate end = LocalDate.of(2026, 12, 31);
        LocalDate curr = start;
        while (!curr.isAfter(end)) {
            list.add(new CalendarDay(curr));
            curr = curr.plusDays(1);
        }
        return list;
    }

    private static void runSimulation(List<CalendarDay> days, Phase initialPhase) {
        System.out.println("\n------------------------------------------------------------------------------------------------------------------------");
        System.out.printf("%-12s | %-10s | %-12s | %-12s | %-18s | %-30s%n", 
                "Date (Day)", "Status", "Start Phase", "End Phase", "Active Lights", "Holiday Name / Explanation");
        System.out.println("------------------------------------------------------------------------------------------------------------------------");

        Phase currentPhase = initialPhase;
        DateTimeFormatter formatter = DateTimeFormatter.ofPattern("yyyy-MM-dd (E)");

        for (CalendarDay day : days) {
            Phase startPhase = currentPhase;
            List<Integer> activeLights;
            Phase endPhase;
            String note;

            if (day.isHoliday()) {
                // Holiday is forced EVEN, next day starts EVEN
                activeLights = EVEN_SET;
                endPhase = Phase.EVEN;
                note = day.holidayName + " (EVEN output, next starts EVEN)";
            } else {
                // Regular day: uses current set
                activeLights = currentPhase.getLights();
                
                // Regular day: Toggles phase for the next day
                endPhase = currentPhase.toggle();
                note = "Normal Alternation";
            }

            String dateStr = day.date.format(formatter);
            String status = day.isHoliday() ? "HOLIDAY" : "NORMAL";
            String lightsVisual = formatLightsVisual(activeLights);

            System.out.printf("%-12s | %-10s | %-12s | %-12s | %-18s | %-30s%n", 
                    dateStr, status, startPhase, endPhase, lightsVisual, note);

            currentPhase = endPhase;
        }
        System.out.println("------------------------------------------------------------------------------------------------------------------------");
    }

    private static String formatLightsVisual(List<Integer> activeLights) {
        StringBuilder sb = new StringBuilder("[ ");
        for (int i = 1; i <= 7; i++) {
            if (activeLights.contains(i)) {
                sb.append(i).append(" ");
            } else {
                sb.append(". ");
            }
        }
        sb.append("]");
        return sb.toString();
    }
}
