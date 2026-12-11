using Abp.Authorization;
using Abp.UI;
using Capstone.Alerts;
using Capstone.Domain;
using Capstone.Personnel;
using Shouldly;
using System;
using System.Linq;
using System.Threading.Tasks;
using Xunit;

namespace Capstone.Tests.Fpms;

/// <summary>Personnel profiles (DEC-244): everyone working on the farm, their highest education and their licenses and certificates.</summary>
public class Personnel_Tests : FpmsTestBase
{
    private static DateOnly Today => FarmClock.Today(FarmClock.Resolve(FarmClock.DefaultTimeZone));

    private static SavePersonInput Caretaker(DateOnly? born = null) => new()
    {
        FirstName = "Jun", LastName = "Dela Cruz", Position = "Caretaker", BirthDate = born ?? new DateOnly(1985, 5, 9), Sex = Sex.Male,
        HiredOn = new DateOnly(2020, 3, 1), EducationLevel = EducationLevel.HighSchool, School = "Siguel National High School", YearFinished = 2002,
    };

    [Fact]
    public async Task The_owner_records_a_worker_without_an_account_with_a_credential_without_a_number()
    {
        var personnel = Resolve<PersonnelAppService>();
        var saved = await personnel.Save(Caretaker());
        saved.Warnings.ShouldBeEmpty();

        var types = await personnel.GetCredentialTypes();
        types.Select(t => t.Name).ShouldContain("TESDA Aquaculture NC II");
        var firstAid = types.Single(t => t.Name == "First aid training");
        await personnel.SaveCredential(new PersonCredentialDto { PersonId = saved.Id, CredentialTypeId = firstAid.Id, IssuedBy = "Philippine Red Cross" });

        var person = await personnel.Get(saved.Id);
        person.FullName.ShouldBe("Jun Dela Cruz");
        person.UserId.ShouldBeNull();
        person.Credentials.Single().Name.ShouldBe("First aid training");
        person.Credentials.Single().Number.ShouldBeNull();
        (await personnel.GetAll(new GetPeopleInput())).ShouldContain(p => p.Id == saved.Id && p.CredentialCount == 1);
    }

    [Fact]
    public async Task Every_account_gets_a_linked_profile_and_a_technician_edits_only_their_contact_details()
    {
        var personnel = Resolve<PersonnelAppService>();
        var everyone = await personnel.GetAll(new GetPeopleInput());
        everyone.Count(p => p.UserName == "tech").ShouldBe(1);
        everyone.Count(p => p.UserName == "owner").ShouldBe(1);
        var other = (await personnel.Save(Caretaker())).Id;

        LoginAsPilotTechnician();
        var mine = await personnel.GetMine();
        mine.ShouldNotBeNull();
        mine.CanEdit.ShouldBeFalse();
        mine.CanEditContact.ShouldBeTrue();
        await personnel.UpdateMine(new UpdateMyContactInput { Phone = "0917 123 4567", Address = "Purok 2, Siguel", EmergencyName = "Ana", EmergencyRelationship = "Sister", EmergencyPhone = "0918 765 4321" });

        await Should.ThrowAsync<AbpAuthorizationException>(() => personnel.Get(other));
        await Should.ThrowAsync<AbpAuthorizationException>(() => personnel.Save(new SavePersonInput { Id = mine.Id, FirstName = "X", LastName = "Y" }));
        await Should.ThrowAsync<AbpAuthorizationException>(() => personnel.GetAll(new GetPeopleInput()));

        var after = await personnel.GetMine();
        after.Phone.ShouldBe("0917 123 4567");
        after.EmergencyRelationship.ShouldBe("Sister");
        after.FirstName.ShouldBe(mine.FirstName);
    }

    [Fact]
    public async Task A_child_below_15_is_refused_and_a_minor_is_warned()
    {
        var personnel = Resolve<PersonnelAppService>();
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.Save(Caretaker(Today.AddYears(-14))));
        var minor = Caretaker(Today.AddYears(-17));
        minor.HiredOn = Today.AddDays(-10);
        minor.YearFinished = null;
        minor.DidNotFinish = true;
        (await personnel.Save(minor)).Warnings.ShouldContain(w => w.Kind == "Minor");
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.Save(Caretaker(Today.AddDays(1))));
    }

    [Fact]
    public async Task An_account_is_linked_to_one_person_only()
    {
        var personnel = Resolve<PersonnelAppService>();
        await personnel.GetAll(new GetPeopleInput());
        var techAccount = (await personnel.GetAccounts()).Single(a => a.UserName == "tech");
        techAccount.PersonId.ShouldNotBeNull();

        var jun = (await personnel.Save(Caretaker())).Id;
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.LinkAccount(new LinkAccountInput { PersonId = jun, UserId = techAccount.Id }));
        await personnel.LinkAccount(new LinkAccountInput { PersonId = techAccount.PersonId.Value, UserId = null });
        await personnel.LinkAccount(new LinkAccountInput { PersonId = jun, UserId = techAccount.Id });
        (await personnel.Get(jun)).UserName.ShouldBe("tech");
    }

    [Fact]
    public async Task The_farm_names_its_own_licenses_and_a_removed_one_stays_on_who_holds_it()
    {
        var personnel = Resolve<PersonnelAppService>();
        var jun = (await personnel.Save(Caretaker())).Id;
        var firstAid = (await personnel.GetCredentialTypes()).Single(t => t.Name == "First aid training");
        var id = await personnel.CreateCredentialType(new CredentialTypeDto { Name = "  Pond  aeration seminar " });
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.CreateCredentialType(new CredentialTypeDto { Name = "Pond aeration seminar" }));
        await personnel.SaveCredential(new PersonCredentialDto { PersonId = jun, CredentialTypeId = id, IssueDate = Today.AddDays(-30) });

        var type = (await personnel.GetCredentialTypes()).Single(t => t.Id == id);
        type.Name.ShouldBe("Pond aeration seminar");
        type.PeopleCount.ShouldBe(1);
        await personnel.UpdateCredentialType(new CredentialTypeDto { Id = id, Name = "Aeration seminar", SortOrder = type.SortOrder, IsActive = false });

        (await personnel.Get(jun)).Credentials.Single().Name.ShouldBe("Aeration seminar");
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.SaveCredential(new PersonCredentialDto { PersonId = jun, CredentialTypeId = id }));
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.SaveCredential(new PersonCredentialDto
        {
            PersonId = jun, CredentialTypeId = firstAid.Id, IssueDate = Today, ExpiryDate = Today.AddDays(-1),
        }));
    }

    [Fact]
    public async Task A_credential_about_to_expire_shows_in_the_owners_messages()
    {
        var personnel = Resolve<PersonnelAppService>();
        var jun = (await personnel.Save(Caretaker())).Id;
        var type = (await personnel.GetCredentialTypes()).First(t => t.Name == "First aid training");
        await personnel.SaveCredential(new PersonCredentialDto { PersonId = jun, CredentialTypeId = type.Id, ExpiryDate = Today.AddDays(5) });

        var notes = await Resolve<NotificationAppService>().GetMine(new GetNotificationsInput());
        notes.ShouldContain(n => n.Type == FarmNotificationType.DocumentExpiring && n.Message.Contains("Jun Dela Cruz") && n.Message.Contains("First aid training"));
        (await personnel.GetAll(new GetPeopleInput())).Single(p => p.Id == jun).HasExpiringSoon.ShouldBeTrue();
    }

    [Fact]
    public async Task A_person_who_left_keeps_their_page_and_leaves_the_default_list()
    {
        var personnel = Resolve<PersonnelAppService>();
        var jun = (await personnel.Save(Caretaker())).Id;
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.SetStatus(new SetPersonStatusInput { Id = jun, Status = PersonStatus.Left, LeftOn = new DateOnly(2019, 1, 1) }));
        await personnel.SetStatus(new SetPersonStatusInput { Id = jun, Status = PersonStatus.Left, LeftOn = Today.AddDays(-1) });

        (await personnel.GetAll(new GetPeopleInput())).ShouldNotContain(p => p.Id == jun);
        (await personnel.GetAll(new GetPeopleInput { Status = PersonStatus.Left })).ShouldContain(p => p.Id == jun);
        (await personnel.Get(jun)).Status.ShouldBe(PersonStatus.Left);

        var owner = (await personnel.GetMine()).Id.Value;
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.SetStatus(new SetPersonStatusInput { Id = owner, Status = PersonStatus.Left }));
    }

    [Fact]
    public async Task Another_farms_people_are_not_visible()
    {
        var jun = (await Resolve<PersonnelAppService>().Save(Caretaker())).Id;
        LoginAsSecondFarmOwner();
        var personnel = Resolve<PersonnelAppService>();
        (await personnel.GetAll(new GetPeopleInput { Status = null })).ShouldNotContain(p => p.Id == jun);
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.Get(jun));
    }
}
