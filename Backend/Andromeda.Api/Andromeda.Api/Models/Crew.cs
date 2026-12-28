namespace Andromeda.Api.Models
{
    public class Crew
    {
        public int Id { get; set; }
        public string Name { get; set; } = string.Empty;
        public CrewLevel Level { get; set; }
        public CrewAge Age { get; set; }
        public CrewSize Size { get; set; }

    }

    public enum CrewLevel
    {
        Recreational,
        Competitive,
        Elite
    }


    public enum CrewAge
    {
        Baby = 0,
        JuniorA = 1,
        JuniorB = 2,
        VarsityA = 3,
        VarsityAdult = 4,
        Senior = 5,
        VarsityB = 6,
        Adult = 7,
        Junior = 8,
        Varsity = 9
    }

    public enum CrewSize
    {
        MiniCrew,
        Crew,
        MegaCrew
    }
}
