namespace Ecommerce.Domain.src.Exceptions
{
    public class OrderCancellationException : Exception
    {
        public OrderCancellationException(string message) : base(message)
        {
        }

        public OrderCancellationException(string message, Exception innerException) : base(message, innerException)
        {
        }
    }
}
