using Microsoft.EntityFrameworkCore;
using PerezKombat.Api.Models;

namespace PerezKombat.Api.Data;

public class AppDbContext(DbContextOptions<AppDbContext> options) : DbContext(options)
{
    public DbSet<User> Users => Set<User>();
    public DbSet<Character> Characters => Set<Character>();
    public DbSet<Activity> Activities => Set<Activity>();
    public DbSet<Challenge> Challenges => Set<Challenge>();
    public DbSet<UserChallengeProgress> UserChallengeProgress => Set<UserChallengeProgress>();
    public DbSet<CosmeticUnlock> CosmeticUnlocks => Set<CosmeticUnlock>();

    protected override void OnModelCreating(ModelBuilder modelBuilder)
    {
        modelBuilder.Entity<User>()
            .HasIndex(x => x.Username)
            .IsUnique();

        modelBuilder.Entity<User>()
            .Property(x => x.RoleKey)
            .HasConversion<string>();

        modelBuilder.Entity<Activity>()
            .Property(x => x.Status)
            .HasConversion<string>();

        modelBuilder.Entity<Activity>()
            .Property(x => x.Intensity)
            .HasConversion<string>();

        modelBuilder.Entity<Challenge>()
            .Property(x => x.BonusStatType)
            .HasConversion<string>();

        modelBuilder.Entity<UserChallengeProgress>()
            .Property(x => x.Status)
            .HasConversion<string>();

        modelBuilder.Entity<User>()
            .HasOne(x => x.Character)
            .WithOne(x => x.User)
            .HasForeignKey<Character>(x => x.UserId)
            .OnDelete(DeleteBehavior.Cascade);

        modelBuilder.Entity<Activity>()
            .HasOne(x => x.User)
            .WithMany(x => x.Activities)
            .HasForeignKey(x => x.UserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<Activity>()
            .HasOne(x => x.ValidatorUser)
            .WithMany()
            .HasForeignKey(x => x.ValidatorUserId)
            .OnDelete(DeleteBehavior.Restrict);

        modelBuilder.Entity<CosmeticUnlock>()
            .HasIndex(x => new { x.CharacterId, x.CosmeticKey })
            .IsUnique();

        modelBuilder.Entity<UserChallengeProgress>()
            .HasIndex(x => new { x.UserId, x.ChallengeId })
            .IsUnique();
    }
}
