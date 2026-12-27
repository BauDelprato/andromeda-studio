using Microsoft.EntityFrameworkCore;
using Andromeda.Api.Models;

namespace Andromeda.Api.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options)
            : base(options)
        {
        }

        public DbSet<Student> Students { get; set; }
        public DbSet<Crew> Crews { get; set; }
        public DbSet<StudentCrew> StudentCrew { get; set; }
        public DbSet<Payment> Payments { get; set; }
        public DbSet<Charge> Charges { get; set; }
        public DbSet<ChargePayment> ChargePayments { get; set; }
        public DbSet<Price> Prices { get; set; }

        public DbSet<User> Users { get; set; }
        public DbSet<Discount> Discounts { get; set; } = null!;
        public DbSet<StudentDiscount> StudentDiscounts { get; set; }
        public DbSet<PaymentDiscount> PaymentDiscounts { get; set; }
        public DbSet<CashRegister> CashRegisters { get; set; }
        public DbSet<Agency> Agencies { get; set; }
        public DbSet<Transaction> Transactions { get; set; }
        public DbSet<Category> Categories { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            // DNI único por estudiante.
            modelBuilder.Entity<Student>()
                .HasIndex(s => s.DNI)
                .IsUnique();

            // Permite historial de inscripciones, pero solo una activa por estudiante y Crew.
            modelBuilder.Entity<StudentCrew>()
                .HasIndex(sc => new { sc.StudentId, sc.CrewId })
                .IsUnique();

            // Clave compuesta de ChargePayment.
            modelBuilder.Entity<ChargePayment>()
                .HasKey(cp => new { cp.ChargeId, cp.PaymentId });

            modelBuilder.Entity<ChargePayment>()
                .Property(cp => cp.Amount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<PaymentDiscount>()
                .HasKey(pd => new { pd.PaymentId, pd.DiscountId });

            modelBuilder.Entity<PaymentDiscount>()
                .Property(pd => pd.AppliedAmount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Discount>()
                .Property(d => d.DiscountAmount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<StudentDiscount>()
                .HasKey(sd => new { sd.StudentId, sd.DiscountId });

            modelBuilder.Entity<Payment>()
                .Property(p => p.Amount)
                .HasPrecision(18, 2);

            // Evita eliminar estudiantes que tengan información financiera asociada.
            modelBuilder.Entity<Payment>()
                .HasOne<Student>()
                .WithMany()
                .HasForeignKey(p => p.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            modelBuilder.Entity<Charge>()
                .HasOne(c => c.Student)
                .WithMany()
                .HasForeignKey(c => c.StudentId)
                .OnDelete(DeleteBehavior.Restrict);

            // Charge -> StudentCrew
            // No se permite eliminar un StudentCrew si tiene cargos históricos asociados.
            modelBuilder.Entity<Charge>()
                .HasOne(c => c.StudentCrew)
                .WithMany()
                .HasForeignKey(c => c.StudentCrewId)
                .OnDelete(DeleteBehavior.SetNull);

            // Charge -> Price
            // Un Price puede estar asociado a muchos Charges.
            // No se permite eliminar un Price que tenga cargos históricos asociados.
            modelBuilder.Entity<Charge>()
                .HasOne(c => c.Price)
                .WithMany()
                .HasForeignKey(c => c.PriceId)
                .OnDelete(DeleteBehavior.Restrict);

            // Transaction -> CashRegister
            // Evita eliminar cajas que tengan transacciones asociadas.
            modelBuilder.Entity<Transaction>()
                .HasOne(t => t.CashRegister)
                .WithMany(cr => cr.Transactions)
                .HasForeignKey(t => t.CashRegisterId)
                .OnDelete(DeleteBehavior.Restrict);

            // Transaction -> Category
            // Evita eliminar categorías que tengan transacciones asociadas.
            modelBuilder.Entity<Transaction>()
                .HasOne(t => t.Category)
                .WithMany(c => c.Transactions)
                .HasForeignKey(t => t.CategoryId)
                .OnDelete(DeleteBehavior.Restrict);

            // Transaction -> Payment
            // Cada Payment puede estar asociado a una sola Transaction.
            // PaymentId es nullable para permitir transacciones sin tener un pago asociado.
            modelBuilder.Entity<Transaction>()
                .HasOne(t => t.Payment)
                .WithOne()
                .HasForeignKey<Transaction>(t => t.PaymentId)
                .OnDelete(DeleteBehavior.Restrict);

            // CashRegister -> Agency
            // Evita eliminar sucursales que tengan cajas asociadas.
            modelBuilder.Entity<CashRegister>()
                .HasOne(cr => cr.Agency)
                .WithMany()
                .HasForeignKey(cr => cr.AgencyId)
                .OnDelete(DeleteBehavior.Restrict);

            // Una sola caja por fecha y sucursal. DESCOMENTAR CUANDO ESTEMOS EN PRODUCCIÓN
            //modelBuilder.Entity<CashRegister>()
            //    .HasIndex(cr => new { cr.AgencyId, cr.Date })
            //    .IsUnique();

            // Configuración monetaria.
            modelBuilder.Entity<Charge>()
                .Property(c => c.Amount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<ChargePayment>()
                .Property(cp => cp.DiscountAmount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Payment>()
                .Property(c => c.DiscountAmount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Price>()
                .Property(p => p.Amount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<Transaction>()
                .Property(t => t.Amount)
                .HasPrecision(18, 2);

            modelBuilder.Entity<CashRegister>()
                .Property(cr => cr.OpeningBalance)
                .HasPrecision(18, 2);

            modelBuilder.Entity<CashRegister>()
                .Property(cr => cr.ClosingBalance)
                .HasPrecision(18, 2);
        }
    }
}