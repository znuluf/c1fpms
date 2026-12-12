using Abp.Authorization;
using Abp.UI;
using Capstone.Alerts;
using Capstone.Authorization.Roles;
using Capstone.Domain;
using Capstone.Farms;
using Capstone.Farms.Dto;
using Capstone.Personnel;
using Microsoft.EntityFrameworkCore;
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

    private static SavePersonInput Caretaker(DateOnly? born = null, string position = "Caretaker") => new()
    {
        FirstName = "Jun", LastName = "Dela Cruz", Position = position, BirthDate = born ?? new DateOnly(1985, 5, 9), Sex = Sex.Male,
        HiredOn = new DateOnly(2020, 3, 1), EducationLevel = EducationLevel.HighSchool, School = "Siguel National High School", YearFinished = 2002,
    };

    /// <summary>Jun as a Farm technician, who can sign in (DEC-270).</summary>
    private static SavePersonInput Technician() => Caretaker(position: "Farm technician");

    private static CreateFarmUserInput AccountFor(Guid personId, string userName, string role = StaticRoleNames.Tenants.FarmTechnician) => new()
    {
        PersonId = personId, Name = "Jun", Surname = "Dela Cruz", UserName = userName, EmailAddress = userName + "@example.test",
        RoleName = role, TemporaryPassword = "Temp1234x",
    };

    [Fact]
    public async Task Only_a_farm_owner_or_farm_technician_is_given_an_account_and_the_role_follows_the_position()
    {
        var personnel = Resolve<PersonnelAppService>();
        var users = Resolve<FarmUserAppService>();
        var helper = (await personnel.Save(Caretaker(position: "Harvest helper"))).Id;
        (await personnel.Get(helper)).SignInRole.ShouldBeNull();
        var refused = await Should.ThrowAsync<UserFriendlyException>(() => users.Create(AccountFor(helper, "helper")));
        refused.Message.ShouldContain("Harvest helper");

        // The position is matched ignoring case and spaces; the role asked for is replaced by the position's.
        var jun = (await personnel.Save(Caretaker(position: " farm TECHNICIAN "))).Id;
        (await personnel.Get(jun)).SignInRole.ShouldBe(StaticRoleNames.Tenants.FarmTechnician);
        var created = await users.Create(AccountFor(jun, "jdc", StaticRoleNames.Tenants.FarmOwner));
        created.RoleName.ShouldBe(StaticRoleNames.Tenants.FarmTechnician);
    }

    [Fact]
    public async Task An_account_is_linked_only_to_a_person_whose_position_gives_its_role()
    {
        var personnel = Resolve<PersonnelAppService>();
        await personnel.GetAll(new GetPeopleInput());
        var techAccount = (await personnel.GetAccounts()).Single(a => a.UserName == "tech");
        techAccount.RoleName.ShouldBe(StaticRoleNames.Tenants.FarmTechnician);

        var caretaker = (await personnel.Save(Caretaker())).Id;
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.LinkAccount(new LinkAccountInput { PersonId = caretaker, UserId = techAccount.Id }));
        var owner = (await personnel.Save(Caretaker(position: "Farm owner"))).Id;
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.LinkAccount(new LinkAccountInput { PersonId = owner, UserId = techAccount.Id }));
        (await personnel.Get(owner)).UserId.ShouldBeNull();
    }

    [Fact]
    public async Task A_person_with_an_account_keeps_the_position_of_its_role_and_a_role_change_moves_it()
    {
        var personnel = Resolve<PersonnelAppService>();
        var users = Resolve<FarmUserAppService>();
        var jun = (await personnel.Save(Technician())).Id;
        var created = await users.Create(AccountFor(jun, "jdc2"));

        var profile = await personnel.Get(jun);
        profile.Position = "Harvest helper";
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.Save(profile));
        (await personnel.Get(jun)).Position.ShouldBe("Farm technician");

        await users.Update(new UpdateFarmUserInput { Id = created.Id, Name = "Jun", Surname = "Dela Cruz", EmailAddress = null, RoleName = StaticRoleNames.Tenants.FarmOwner });
        (await personnel.Get(jun)).Position.ShouldBe("Farm owner");
    }

    [Fact]
    public async Task A_position_is_kept_in_one_spelling_and_the_two_that_sign_in_are_listed_first()
    {
        var personnel = Resolve<PersonnelAppService>();
        var owner = (await personnel.Save(Caretaker(position: " farm OWNER "))).Id;
        (await personnel.Get(owner)).Position.ShouldBe("Farm owner");
        var caretaker = (await personnel.Save(Caretaker(position: "caretaker"))).Id;
        (await personnel.Get(caretaker)).Position.ShouldBe("Caretaker");

        // A new position keeps the spelling of the first person who has it (DEC-272).
        await personnel.Save(Caretaker(position: "Feeder"));
        var second = (await personnel.Save(Caretaker(position: "FEEDER"))).Id;
        (await personnel.Get(second)).Position.ShouldBe("Feeder");

        var positions = await personnel.GetPositions();
        positions.Take(2).ShouldBe(new[] { "Farm owner", "Farm technician" });
        positions.Count(x => x.Equals("feeder", StringComparison.OrdinalIgnoreCase)).ShouldBe(1);
        positions.Count(x => x.Equals("farm owner", StringComparison.OrdinalIgnoreCase)).ShouldBe(1);
    }

    [Fact]
    public async Task A_person_and_their_account_share_one_name()
    {
        var personnel = Resolve<PersonnelAppService>();
        var users = Resolve<FarmUserAppService>();
        var jun = (await personnel.Save(Technician())).Id;
        var created = await users.Create(AccountFor(jun, "jdc3"));

        var profile = await personnel.Get(jun);
        profile.FirstName = "Junior";
        await personnel.Save(profile);
        (await users.GetAll()).Single(u => u.Id == created.Id).Name.ShouldBe("Junior");

        await users.Update(new UpdateFarmUserInput { Id = created.Id, Name = "Jun", Surname = "Cruz", EmailAddress = null, RoleName = StaticRoleNames.Tenants.FarmTechnician });
        var renamed = await personnel.Get(jun);
        renamed.FirstName.ShouldBe("Jun");
        renamed.LastName.ShouldBe("Cruz");
    }

    [Fact]
    public async Task The_account_of_someone_marked_left_is_not_turned_on_until_they_are_active_again()
    {
        var personnel = Resolve<PersonnelAppService>();
        var users = Resolve<FarmUserAppService>();
        await personnel.GetAll(new GetPeopleInput());
        var techAccount = (await personnel.GetAccounts()).Single(a => a.UserName == "tech");
        await personnel.SetStatus(new SetPersonStatusInput { Id = techAccount.PersonId.Value, Status = PersonStatus.Left, LeftOn = Today, DeactivateAccount = true });

        var refused = await Should.ThrowAsync<UserFriendlyException>(() => users.SetActive(new SetUserActiveInput { Id = techAccount.Id, IsActive = true }));
        refused.Message.ShouldContain("Left");

        await personnel.SetStatus(new SetPersonStatusInput { Id = techAccount.PersonId.Value, Status = PersonStatus.Active });
        await users.SetActive(new SetUserActiveInput { Id = techAccount.Id, IsActive = true });
        (await personnel.GetAccounts()).Single(a => a.UserName == "tech").IsActive.ShouldBeTrue();
    }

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
    public async Task Linking_an_account_moves_it_off_its_untouched_placeholder_and_removes_that_profile()
    {
        var personnel = Resolve<PersonnelAppService>();
        await personnel.GetAll(new GetPeopleInput());
        var techAccount = (await personnel.GetAccounts()).Single(a => a.UserName == "tech");
        techAccount.PersonId.ShouldNotBeNull();
        techAccount.OnPlaceholder.ShouldBeTrue();
        var placeholder = techAccount.PersonId.Value;

        var jun = (await personnel.Save(Technician())).Id;
        await personnel.LinkAccount(new LinkAccountInput { PersonId = jun, UserId = techAccount.Id });

        (await personnel.Get(jun)).UserName.ShouldBe("tech");
        var everyone = await personnel.GetAll(new GetPeopleInput { Status = null });
        everyone.ShouldNotContain(p => p.Id == placeholder);
        everyone.Count(p => p.UserName == "tech").ShouldBe(1);
        var after = (await personnel.GetAccounts()).Single(a => a.UserName == "tech");
        after.PersonId.ShouldBe(jun);
        after.OnPlaceholder.ShouldBeFalse();
    }

    [Fact]
    public async Task An_account_on_a_profile_someone_filled_in_is_not_moved()
    {
        var personnel = Resolve<PersonnelAppService>();
        await personnel.GetAll(new GetPeopleInput());
        var techAccount = (await personnel.GetAccounts()).Single(a => a.UserName == "tech");
        var profile = await personnel.Get(techAccount.PersonId.Value);
        profile.Phone = "0917 123 4567";
        await personnel.Save(profile);
        (await personnel.GetAccounts()).Single(a => a.UserName == "tech").OnPlaceholder.ShouldBeFalse();

        var jun = (await personnel.Save(Technician())).Id;
        await Should.ThrowAsync<UserFriendlyException>(() => personnel.LinkAccount(new LinkAccountInput { PersonId = jun, UserId = techAccount.Id }));
        await personnel.LinkAccount(new LinkAccountInput { PersonId = techAccount.PersonId.Value, UserId = null });
        await personnel.LinkAccount(new LinkAccountInput { PersonId = jun, UserId = techAccount.Id });
        (await personnel.Get(jun)).UserName.ShouldBe("tech");
        (await personnel.Get(techAccount.PersonId.Value)).UserId.ShouldBeNull();
    }

    [Fact]
    public async Task An_account_made_for_someone_on_the_people_list_is_linked_to_them_with_no_second_profile()
    {
        var personnel = Resolve<PersonnelAppService>();
        var jun = (await personnel.Save(Technician())).Id;
        var created = await Resolve<FarmUserAppService>().Create(new CreateFarmUserInput
        {
            PersonId = jun, Name = "Jun", Surname = "Dela Cruz", UserName = "jdelacruz", EmailAddress = "jun@example.test",
            RoleName = StaticRoleNames.Tenants.FarmTechnician, TemporaryPassword = "Temp1234x",
        });
        created.PersonId.ShouldBe(jun);

        var everyone = await personnel.GetAll(new GetPeopleInput { Status = null });
        everyone.Count(p => p.UserName == "jdelacruz").ShouldBe(1);
        everyone.Count(p => p.LastName == "Dela Cruz").ShouldBe(1);

        var left = (await personnel.Save(Technician())).Id;
        await personnel.SetStatus(new SetPersonStatusInput { Id = left, Status = PersonStatus.Left, LeftOn = Today.AddDays(-1) });
        await Should.ThrowAsync<UserFriendlyException>(() => Resolve<FarmUserAppService>().Create(new CreateFarmUserInput
        {
            PersonId = left, Name = "Jun", Surname = "Dela Cruz", UserName = "jdelacruz2", EmailAddress = "jun2@example.test",
            RoleName = StaticRoleNames.Tenants.FarmTechnician, TemporaryPassword = "Temp1234x",
        }));
    }

    [Fact]
    public async Task An_account_made_without_a_person_gets_its_placeholder_profile_at_once()
    {
        var created = await Resolve<FarmUserAppService>().Create(new CreateFarmUserInput
        {
            Name = "Nina", Surname = "New", UserName = "nina", EmailAddress = "nina@example.test",
            RoleName = StaticRoleNames.Tenants.FarmTechnician, TemporaryPassword = "Temp1234x",
        });
        created.PersonId.ShouldNotBeNull();
        Q(c => c.People.IgnoreQueryFilters().Count(p => p.UserId == created.Id && p.IsPlaceholder && p.Position == "Farm technician")).ShouldBe(1);
    }

    [Fact]
    public async Task Marking_someone_left_turns_off_their_sign_in_and_marking_them_active_leaves_it_off()
    {
        var personnel = Resolve<PersonnelAppService>();
        await personnel.GetAll(new GetPeopleInput());
        var techAccount = (await personnel.GetAccounts()).Single(a => a.UserName == "tech");
        techAccount.IsActive.ShouldBeTrue();

        await personnel.SetStatus(new SetPersonStatusInput { Id = techAccount.PersonId.Value, Status = PersonStatus.Left, LeftOn = Today, DeactivateAccount = true });
        (await personnel.GetAccounts()).Single(a => a.UserName == "tech").IsActive.ShouldBeFalse();

        await personnel.SetStatus(new SetPersonStatusInput { Id = techAccount.PersonId.Value, Status = PersonStatus.Active });
        (await personnel.GetAccounts()).Single(a => a.UserName == "tech").IsActive.ShouldBeFalse();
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
